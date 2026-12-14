import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  Edit3,
  Eye,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type {
  CmsColors,
  CmsMenuLabels,
  GalleryItem,
  StoredFileRef,
  StudentDashboardCms,
} from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import { normalizeCmsColors, normalizeStudentDashboardCms } from '../../services/seedData';
import { saveFileToIndexedDb } from '../../services/storage/indexedDb';
import { createId } from '../../utils/formatters';
import { ResolvedImage } from '../shared/StopMotionUI';

type CmsTab = 'warna' | 'siswa_ui' | 'galeri' | 'identitas' | 'background';
type BgPageKey = 'login' | 'siswa' | 'admin' | 'guru';

const COLOR_PRESETS: { name: string; colors: Required<CmsColors> }[] = [
  {
    name: 'Royal Navy & Gold (Default)',
    colors: {
      primary: '#0F172A',
      secondary: '#1E3A8A',
      accent: '#D97706',
      success: '#059669',
      background: '#F8FAFC',
      text: '#0F172A',
      mutedText: '#64748B',
      gradFrom: '#1E3A8A',
      gradTo: '#312E81',
      sidebarBg: '#FFFFFF',
      headerBg: '#FFFFFF',
      cardBg: '#FFFFFF',
      insetBg: '#F1F5F9',
      borderColor: '#CBD5E1',
      menuBoxBg: '#F1F5F9',
      menuBoxText: '#334155',
      menuActiveBg: '#1E3A8A',
      menuActiveText: '#FFFFFF',
      inputBg: '#FFFFFF',
      inputText: '#0F172A',
      inputBorder: '#94A3B8',
      buttonText: '#FFFFFF',
    },
  },
  {
    name: 'Emerald Scholar',
    colors: {
      primary: '#064E3B',
      secondary: '#047857',
      accent: '#D97706',
      success: '#10B981',
      background: '#ECFDF5',
      text: '#064E3B',
      mutedText: '#3B6E5C',
      gradFrom: '#065F46',
      gradTo: '#0F766E',
      sidebarBg: '#F0FDF9',
      headerBg: '#FFFFFF',
      cardBg: '#FFFFFF',
      insetBg: '#D1FAE5',
      borderColor: '#A7F3D0',
      menuBoxBg: '#D1FAE5',
      menuBoxText: '#065F46',
      menuActiveBg: '#047857',
      menuActiveText: '#FFFFFF',
      inputBg: '#F8FFFC',
      inputText: '#064E3B',
      inputBorder: '#6EE7B7',
      buttonText: '#FFFFFF',
    },
  },
  {
    name: 'Crimson Prestige',
    colors: {
      primary: '#450A0A',
      secondary: '#991B1B',
      accent: '#CA8A04',
      success: '#059669',
      background: '#FEF2F2',
      text: '#450A0A',
      mutedText: '#7F1D1D',
      gradFrom: '#7F1D1D',
      gradTo: '#9A3412',
      sidebarBg: '#FFF7F7',
      headerBg: '#FFFFFF',
      cardBg: '#FFFFFF',
      insetBg: '#FEE2E2',
      borderColor: '#FECACA',
      menuBoxBg: '#FEE2E2',
      menuBoxText: '#7F1D1D',
      menuActiveBg: '#991B1B',
      menuActiveText: '#FFFFFF',
      inputBg: '#FFFBFB',
      inputText: '#450A0A',
      inputBorder: '#FCA5A5',
      buttonText: '#FFFFFF',
    },
  },
  {
    name: 'Ocean Sapphire',
    colors: {
      primary: '#0C4A6E',
      secondary: '#0369A1',
      accent: '#EA580C',
      success: '#059669',
      background: '#F0F9FF',
      text: '#0C4A6E',
      mutedText: '#475569',
      gradFrom: '#075985',
      gradTo: '#1D4ED8',
      sidebarBg: '#F8FDFF',
      headerBg: '#FFFFFF',
      cardBg: '#FFFFFF',
      insetBg: '#E0F2FE',
      borderColor: '#BAE6FD',
      menuBoxBg: '#E0F2FE',
      menuBoxText: '#075985',
      menuActiveBg: '#0284C7',
      menuActiveText: '#FFFFFF',
      inputBg: '#FFFFFF',
      inputText: '#0C4A6E',
      inputBorder: '#7DD3FC',
      buttonText: '#FFFFFF',
    },
  },
  {
    name: 'Midnight Dark Slate',
    colors: {
      primary: '#F8FAFC',
      secondary: '#38BDF8',
      accent: '#F59E0B',
      success: '#34D399',
      background: '#0B1120',
      text: '#F1F5F9',
      mutedText: '#94A3B8',
      gradFrom: '#1D4ED8',
      gradTo: '#4F46E5',
      sidebarBg: '#0F172A',
      headerBg: '#0F172A',
      cardBg: '#1E293B',
      insetBg: '#0F172A',
      borderColor: '#334155',
      menuBoxBg: '#1E293B',
      menuBoxText: '#CBD5E1',
      menuActiveBg: '#2563EB',
      menuActiveText: '#FFFFFF',
      inputBg: '#0F172A',
      inputText: '#F8FAFC',
      inputBorder: '#475569',
      buttonText: '#FFFFFF',
    },
  },
];

export const AdminCmsCustomizer: React.FC = () => {
  const { db, syncStatus, updateCms, saveCmsNow, resetCmsToDefault, pushToast } = useLms();
  const cms = db.cmsConfig;
  const activeColors = normalizeCmsColors(cms.colors);
  const sd = normalizeStudentDashboardCms(cms.studentDashboard);

  const [activeTab, setActiveTab] = useState<CmsTab>('siswa_ui');
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [bgUrlInputs, setBgUrlInputs] = useState<Record<BgPageKey, string>>({
    login: '',
    siswa: '',
    admin: '',
    guru: '',
  });

  // Add / Edit Gallery Form
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [newGalTitle, setNewGalTitle] = useState('');
  const [newGalCaption, setNewGalCaption] = useState('');
  const [newGalBadge, setNewGalBadge] = useState('Informasi');
  const [newGalUrl, setNewGalUrl] = useState('');
  const [newGalFileRef, setNewGalFileRef] = useState<StoredFileRef | null>(null);
  const [newGalOnLogin, setNewGalOnLogin] = useState(true);
  const [newGalOnDash, setNewGalOnDash] = useState(true);

  const updateStudentDashboard = (patch: Partial<StudentDashboardCms>) => {
    updateCms((prev) => ({
      ...prev,
      studentDashboard: {
        ...normalizeStudentDashboardCms(prev.studentDashboard),
        ...patch,
      },
    }));
  };

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ref = await saveFileToIndexedDb(file);
    updateCms((prev) => ({ ...prev, logo: ref }));
    pushToast({ type: 'success', title: 'Logo LMS berhasil diganti!' });
    e.target.value = '';
  };

  const handleLogoUrlApply = () => {
    const url = logoUrlInput.trim();
    if (!url) return;
    updateCms((prev) => ({
      ...prev,
      logo: {
        id: createId('logo_url'),
        name: 'custom-logo',
        mimeType: 'image/png',
        size: 0,
        uploadedAt: new Date().toISOString(),
        source: 'url',
        url,
      },
    }));
    setLogoUrlInput('');
    pushToast({ type: 'success', title: 'Logo dari URL diterapkan!' });
  };

  const handleBgUpload = async (page: BgPageKey, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ref = await saveFileToIndexedDb(file);
    updateCms((prev) => ({
      ...prev,
      backgrounds: {
        ...prev.backgrounds,
        [page]: {
          ...prev.backgrounds[page],
          image: ref,
          opacity: prev.backgrounds[page].opacity || 18,
        },
      },
    }));
    pushToast({ type: 'success', title: `Background halaman ${page.toUpperCase()} diperbarui!` });
    e.target.value = '';
  };

  const handleBgUrlApply = (page: BgPageKey) => {
    const url = bgUrlInputs[page].trim();
    if (!url) return;
    updateCms((prev) => ({
      ...prev,
      backgrounds: {
        ...prev.backgrounds,
        [page]: {
          ...prev.backgrounds[page],
          image: {
            id: createId(`bg_${page}`),
            name: `bg-${page}`,
            mimeType: 'image/jpeg',
            size: 0,
            uploadedAt: new Date().toISOString(),
            source: 'url',
            url,
          },
          opacity: prev.backgrounds[page].opacity || 18,
        },
      },
    }));
    setBgUrlInputs((p) => ({ ...p, [page]: '' }));
    pushToast({ type: 'success', title: `Background URL ${page.toUpperCase()} diterapkan!` });
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ref = await saveFileToIndexedDb(file);
    setNewGalFileRef(ref);
    setNewGalUrl('');
    e.target.value = '';
  };

  const resetGalleryForm = () => {
    setEditingGalleryId(null);
    setNewGalTitle('');
    setNewGalCaption('');
    setNewGalBadge('Informasi');
    setNewGalUrl('');
    setNewGalFileRef(null);
    setNewGalOnLogin(true);
    setNewGalOnDash(true);
  };

  const handleStartEditGallery = (g: GalleryItem) => {
    setEditingGalleryId(g.id);
    setNewGalTitle(g.title);
    setNewGalCaption(g.caption);
    setNewGalBadge(g.badge || '');
    setNewGalFileRef(g.image);
    setNewGalUrl(g.image?.source === 'url' ? g.image.url || '' : '');
    setNewGalOnLogin(g.showOnLogin);
    setNewGalOnDash(g.showOnDashboard);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMoveGallery = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= cms.gallery.length) return;
    updateCms((prev) => {
      const next = [...prev.gallery];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, gallery: next };
    });
  };

  const handleSubmitGalleryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGalTitle.trim()) {
      pushToast({ type: 'error', title: 'Judul foto / banner wajib diisi.' });
      return;
    }

    const urlTrimmed = newGalUrl.trim();
    let imageRef: StoredFileRef | null = null;
    if (urlTrimmed && (!newGalFileRef || newGalFileRef.url !== urlTrimmed)) {
      imageRef = {
        id: createId('gal_url'),
        name: 'gallery-image',
        mimeType: 'image/jpeg',
        size: 0,
        uploadedAt: new Date().toISOString(),
        source: 'url',
        url: urlTrimmed,
      };
    } else if (newGalFileRef) {
      imageRef = newGalFileRef;
    }

    if (!imageRef) {
      pushToast({
        type: 'error',
        title: 'Unggah gambar atau masukkan URL gambar terlebih dahulu.',
      });
      return;
    }

    if (editingGalleryId) {
      updateCms((prev) => ({
        ...prev,
        gallery: prev.gallery.map((item) =>
          item.id === editingGalleryId
            ? {
                ...item,
                title: newGalTitle.trim(),
                caption: newGalCaption.trim(),
                badge: newGalBadge.trim() || undefined,
                image: imageRef,
                showOnLogin: newGalOnLogin,
                showOnDashboard: newGalOnDash,
              }
            : item
        ),
      }));
      pushToast({
        type: 'success',
        title: 'Item Informasi & Galeri diperbarui!',
        description: 'Perubahan langsung tampil di Dashboard Siswa & Halaman Login.',
      });
    } else {
      updateCms((prev) => ({
        ...prev,
        gallery: [
          {
            id: createId('gal'),
            title: newGalTitle.trim(),
            caption: newGalCaption.trim(),
            badge: newGalBadge.trim() || undefined,
            image: imageRef,
            showOnLogin: newGalOnLogin,
            showOnDashboard: newGalOnDash,
          },
          ...prev.gallery,
        ],
      }));
      pushToast({
        type: 'success',
        title: 'Item Informasi & Galeri berhasil ditambahkan!',
      });
    }

    resetGalleryForm();
  };

  const handleUpdateColor = (key: keyof Required<CmsColors>, value: string) => {
    updateCms((prev) => ({
      ...prev,
      colors: {
        ...normalizeCmsColors(prev.colors),
        [key]: value,
      },
    }));
  };

  const handleForceCloudSync = async () => {
    const ok = await saveCmsNow();
    if (ok) {
      pushToast({
        type: 'success',
        title: 'Seluruh tampilan CMS tersinkron ke Cloud!',
        description: 'Perubahan langsung aktif di Dashboard Siswa, Guru, Admin, dan Login.',
      });
    }
  };

  const menuLabelEntries: [keyof CmsMenuLabels, string][] = [
    ['siswaProfil', 'Menu Siswa 1 (Profil)'],
    ['siswaRuangBelajar', 'Menu Siswa 2 (Ruang Belajar)'],
    ['adminMonitoring', 'Menu Admin: Monitoring'],
    ['adminAkun', 'Menu Admin: Akun Siswa'],
    ['adminBiodata', 'Menu Admin: Biodata & Dokumen'],
    ['adminNilai', 'Menu Admin: Hasil Nilai'],
    ['adminMateri', 'Menu Admin: Materi'],
    ['adminSoal', 'Menu Admin: Soal & Ujian'],
    ['adminToken', 'Menu Admin: Token Akses'],
    ['adminCms', 'Menu Admin: Website Customizer'],
    ['guruMateri', 'Menu Guru: Materi'],
  ];

  const colorSections: {
    title: string;
    desc: string;
    fields: [keyof Required<CmsColors>, string][];
  }[] = [
    {
      title: '1. Background, Sidebar, Header & Kotak Konten (Card)',
      desc: 'Atur warna dasar halaman, panel sidebar, topbar/footer, kotak kartu, dan sub-kotak.',
      fields: [
        ['background', 'Background Halaman'],
        ['sidebarBg', 'Background Sidebar & Drawer'],
        ['headerBg', 'Background Header & Footer'],
        ['cardBg', 'Background Kotak Card / Panel'],
        ['insetBg', 'Background Sub-Kotak / Tabel'],
        ['borderColor', 'Warna Garis & Border Kotak'],
      ],
    },
    {
      title: '2. Kotak Menu, Tab & Navigasi',
      desc: 'Atur warna kotak menu saat tidak aktif dan saat dipilih (aktif) di Admin, Guru, & Siswa.',
      fields: [
        ['menuBoxBg', 'Background Kotak Menu / Tab'],
        ['menuBoxText', 'Warna Teks Menu / Tab'],
        ['menuActiveBg', 'Background Menu / Tab Aktif'],
        ['menuActiveText', 'Warna Teks Menu Aktif'],
      ],
    },
    {
      title: '3. Box Field / Kotak Input & Form',
      desc: 'Atur warna latar belakang, teks, dan garis pinggir seluruh kotak input, dropdown, dan textarea.',
      fields: [
        ['inputBg', 'Background Box Field / Input'],
        ['inputText', 'Warna Teks di Box Field'],
        ['inputBorder', 'Warna Border Box Field'],
      ],
    },
    {
      title: '4. Tombol, Gradasi Banner, Aksen & Teks',
      desc: 'Atur warna gradasi hero/tombol utama, warna aksen, status sukses, serta warna teks.',
      fields: [
        ['gradFrom', 'Gradasi Awal (Hero & Tombol)'],
        ['gradTo', 'Gradasi Akhir (Hero & Tombol)'],
        ['buttonText', 'Warna Teks Tombol Utama/Aksen'],
        ['secondary', 'Aksen Utama & Badge/Link'],
        ['accent', 'Accent / Highlight'],
        ['success', 'Success / Status Aktif'],
        ['primary', 'Primary (Elemen Utama)'],
        ['text', 'Warna Teks Utama'],
        ['mutedText', 'Warna Teks Sekunder / Deskripsi'],
      ],
    },
  ];

  const bgPages: { key: BgPageKey; label: string; desc: string }[] = [
    { key: 'login', label: 'Halaman Login', desc: 'Latar belakang gerbang masuk LMS' },
    { key: 'siswa', label: 'Dashboard Siswa', desc: 'Latar belakang seluruh menu Siswa' },
    { key: 'admin', label: 'Dashboard Admin', desc: 'Latar belakang seluruh panel Admin' },
    { key: 'guru', label: 'Dashboard Guru', desc: 'Latar belakang ruang kelola Guru' },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 animate-stop-motion-enter">
      {/* Left Editor Column (8 cols) */}
      <div className="space-y-5 xl:col-span-8">
        {/* Top Bar + Sync & Reset Default */}
        <div className="emboss-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['siswa_ui', 'Elemen Dashboard Siswa', <LayoutDashboard key="s" className="h-4 w-4" />],
                ['galeri', 'Informasi & Galeri', <Sparkles key="g" className="h-4 w-4" />],
                ['warna', 'Warna Semua Elemen', <Palette key="w" className="h-4 w-4" />],
                ['identitas', 'Identitas, Logo & Menu', <Type key="i" className="h-4 w-4" />],
                ['background', 'Background Halaman', <ImageIcon key="b" className="h-4 w-4" />],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-all ${
                  activeTab === id ? 'lms-menu-item-active' : 'lms-menu-item'
                }`}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleForceCloudSync()}
              className="emboss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
            >
              <Save className="h-3.5 w-3.5" />
              {syncStatus === 'syncing' ? 'Menyimpan...' : 'Simpan & Terapkan'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    'Kembalikan seluruh pengaturan tampilan CMS (warna, elemen siswa, teks, logo, background, galeri) ke default?'
                  )
                ) {
                  resetCmsToDefault();
                  resetGalleryForm();
                  pushToast({
                    type: 'info',
                    title: 'Tampilan CMS berhasil di-reset ke Default!',
                  });
                }
              }}
              className="emboss-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-rose-700 lms-preserve-color"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Default
            </button>
          </div>
        </div>

        {/* === TAB BARU: KONTROL SEMUA ELEMEN DASHBOARD SISWA === */}
        {activeTab === 'siswa_ui' && (
          <div className="space-y-5">
            {/* 1. Banner Sambutan & Pengumuman Siswa */}
            <div className="emboss-card rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    1. Banner Sambutan & Pengumuman Dashboard Siswa
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ubah teks, warna gradasi khusus banner, serta aktifkan kotak pengumuman penting di bagian atas Dashboard Siswa.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-800">
                  <input
                    type="checkbox"
                    checked={sd.showWelcomeBanner}
                    onChange={(e) => updateStudentDashboard({ showWelcomeBanner: e.target.checked })}
                    className="rounded accent-indigo-700"
                  />
                  Tampilkan Banner
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Label Badge Kurikulum
                  </label>
                  <input
                    type="text"
                    value={sd.curriculumBadgePrefix}
                    onChange={(e) =>
                      updateStudentDashboard({ curriculumBadgePrefix: e.target.value })
                    }
                    className="emboss-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Kata Sapaan (diikuti Nama Siswa)
                  </label>
                  <input
                    type="text"
                    value={sd.greetingPrefix}
                    onChange={(e) => updateStudentDashboard({ greetingPrefix: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Deskripsi Banner Sambutan Siswa
                  </label>
                  <textarea
                    rows={2}
                    value={sd.welcomeSubtitle}
                    onChange={(e) => updateStudentDashboard({ welcomeSubtitle: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                {/* Warna khusus Banner Siswa */}
                <div className="emboss-inset flex items-center justify-between gap-2 rounded-2xl p-3">
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">Gradasi Banner Awal</p>
                    <p className="text-[10px] text-slate-500">
                      {sd.bannerFromColor || 'Ikut Tema Utama'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={sd.bannerFromColor || activeColors.gradFrom}
                      onChange={(e) => updateStudentDashboard({ bannerFromColor: e.target.value })}
                      className="lms-preserve-color h-8 w-10 cursor-pointer rounded-lg border border-slate-300 bg-transparent p-0.5"
                    />
                    {sd.bannerFromColor && (
                      <button
                        type="button"
                        onClick={() => updateStudentDashboard({ bannerFromColor: '' })}
                        className="rounded-lg px-2 py-1 text-[10px] font-bold text-rose-600"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                </div>

                <div className="emboss-inset flex items-center justify-between gap-2 rounded-2xl p-3">
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">Gradasi Banner Akhir</p>
                    <p className="text-[10px] text-slate-500">
                      {sd.bannerToColor || 'Ikut Tema Utama'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={sd.bannerToColor || activeColors.gradTo}
                      onChange={(e) => updateStudentDashboard({ bannerToColor: e.target.value })}
                      className="lms-preserve-color h-8 w-10 cursor-pointer rounded-lg border border-slate-300 bg-transparent p-0.5"
                    />
                    {sd.bannerToColor && (
                      <button
                        type="button"
                        onClick={() => updateStudentDashboard({ bannerToColor: '' })}
                        className="rounded-lg px-2 py-1 text-[10px] font-bold text-rose-600"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                </div>

                <div className="emboss-inset flex items-center justify-between gap-2 rounded-2xl p-3 md:col-span-2">
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">Warna Teks Banner Siswa</p>
                    <p className="font-mono text-[10px] text-slate-500">{sd.bannerTextColor}</p>
                  </div>
                  <input
                    type="color"
                    value={sd.bannerTextColor || '#FFFFFF'}
                    onChange={(e) => updateStudentDashboard({ bannerTextColor: e.target.value })}
                    className="lms-preserve-color h-8 w-10 cursor-pointer rounded-lg border border-slate-300 bg-transparent p-0.5"
                  />
                </div>
              </div>

              {/* Kotak Pengumuman Penting Siswa */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-slate-900">
                    Kotak Pengumuman Khusus Siswa (Banner Informasi Atas)
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={sd.announcementEnabled}
                      onChange={(e) =>
                        updateStudentDashboard({ announcementEnabled: e.target.checked })
                      }
                      className="rounded accent-indigo-700"
                    />
                    Aktifkan Pengumuman
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={sd.announcementTitle}
                    onChange={(e) => updateStudentDashboard({ announcementTitle: e.target.value })}
                    placeholder="Judul Pengumuman..."
                    className="emboss-input rounded-xl px-3 py-2 text-xs font-bold"
                  />
                  <div className="flex items-center gap-2">
                    <label className="flex flex-1 items-center justify-between rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold">
                      <span>BG</span>
                      <input
                        type="color"
                        value={sd.announcementBg || '#FEF3C7'}
                        onChange={(e) => updateStudentDashboard({ announcementBg: e.target.value })}
                        className="lms-preserve-color h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                    <label className="flex flex-1 items-center justify-between rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold">
                      <span>Teks</span>
                      <input
                        type="color"
                        value={sd.announcementTextColor || '#92400E'}
                        onChange={(e) =>
                          updateStudentDashboard({ announcementTextColor: e.target.value })
                        }
                        className="lms-preserve-color h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                  </div>
                  <textarea
                    rows={2}
                    value={sd.announcementText}
                    onChange={(e) => updateStudentDashboard({ announcementText: e.target.value })}
                    placeholder="Isi pengumuman untuk seluruh siswa (mis. Jadwal ujian, info daftar ulang, dll)..."
                    className="emboss-input rounded-xl px-3 py-2 text-xs sm:col-span-2"
                  />
                </div>
              </div>
            </div>

            {/* 2. Tab Submenu Ruang Belajar Siswa */}
            <div className="emboss-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  2. Label & Visibilitas Tab Submenu Siswa
                </h3>
                <p className="text-xs text-slate-500">
                  Ganti nama 4 tab utama di Ruang Belajar Siswa atau sembunyikan tab yang belum dibutuhkan.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="emboss-inset rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500">Tab 1 (Statistik)</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={sd.showTabStatistik}
                        onChange={(e) =>
                          updateStudentDashboard({ showTabStatistik: e.target.checked })
                        }
                        className="rounded accent-indigo-700"
                      />
                      Tampil
                    </label>
                  </div>
                  <input
                    type="text"
                    value={sd.tabStatistikLabel}
                    onChange={(e) => updateStudentDashboard({ tabStatistikLabel: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                  />
                </div>

                <div className="emboss-inset rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500">Tab 2 (Materi — Wajib)</span>
                    <span className="text-[10px] font-extrabold text-emerald-700">Selalu Aktif</span>
                  </div>
                  <input
                    type="text"
                    value={sd.tabMateriLabel}
                    onChange={(e) => updateStudentDashboard({ tabMateriLabel: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                  />
                </div>

                <div className="emboss-inset rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500">Tab 3 (Latihan Soal)</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={sd.showTabLatihan}
                        onChange={(e) =>
                          updateStudentDashboard({ showTabLatihan: e.target.checked })
                        }
                        className="rounded accent-indigo-700"
                      />
                      Tampil
                    </label>
                  </div>
                  <input
                    type="text"
                    value={sd.tabLatihanLabel}
                    onChange={(e) => updateStudentDashboard({ tabLatihanLabel: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                  />
                </div>

                <div className="emboss-inset rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500">Tab 4 (Ujian Terjadwal)</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={sd.showTabUjian}
                        onChange={(e) => updateStudentDashboard({ showTabUjian: e.target.checked })}
                        className="rounded accent-indigo-700"
                      />
                      Tampil
                    </label>
                  </div>
                  <input
                    type="text"
                    value={sd.tabUjianLabel}
                    onChange={(e) => updateStudentDashboard({ tabUjianLabel: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                  />
                </div>
              </div>
            </div>

            {/* 3. Kartu Statistik Durasi & Aktivitas Belajar */}
            <div className="emboss-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  3. Kartu Statistik Durasi, Warna Ikon & Riwayat Belajar
                </h3>
                <p className="text-xs text-slate-500">
                  Atur judul, deskripsi, dan warna ikon untuk 3 kartu statistik serta judul & tombol riwayat belajar.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Judul Kartu 1 (PDF)
                  </label>
                  <input
                    type="text"
                    value={sd.statPdfTitle}
                    onChange={(e) => updateStudentDashboard({ statPdfTitle: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Deskripsi Kartu 1
                    </label>
                    <input
                      type="text"
                      value={sd.statPdfDesc}
                      onChange={(e) => updateStudentDashboard({ statPdfDesc: e.target.value })}
                      className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="color"
                    title="Warna Ikon PDF"
                    value={sd.statPdfIconBg || activeColors.gradFrom}
                    onChange={(e) => updateStudentDashboard({ statPdfIconBg: e.target.value })}
                    className="lms-preserve-color h-9 w-10 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-transparent p-0.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Judul Kartu 2 (Video)
                  </label>
                  <input
                    type="text"
                    value={sd.statVideoTitle}
                    onChange={(e) => updateStudentDashboard({ statVideoTitle: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Deskripsi Kartu 2
                    </label>
                    <input
                      type="text"
                      value={sd.statVideoDesc}
                      onChange={(e) => updateStudentDashboard({ statVideoDesc: e.target.value })}
                      className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="color"
                    title="Warna Ikon Video"
                    value={sd.statVideoIconBg || activeColors.accent}
                    onChange={(e) => updateStudentDashboard({ statVideoIconBg: e.target.value })}
                    className="lms-preserve-color h-9 w-10 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-transparent p-0.5"
                  />
                </div>

                <div className="flex items-end gap-2 md:col-span-2">
                  <div className="flex-1">
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Judul Kartu 3 (Total Akumulasi)
                    </label>
                    <input
                      type="text"
                      value={sd.statTotalTitle}
                      onChange={(e) => updateStudentDashboard({ statTotalTitle: e.target.value })}
                      className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <input
                    type="color"
                    title="Warna Ikon Total"
                    value={sd.statTotalIconBg || activeColors.success}
                    onChange={(e) => updateStudentDashboard({ statTotalIconBg: e.target.value })}
                    className="lms-preserve-color h-9 w-10 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-transparent p-0.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Judul Kotak Proporsi & Riwayat
                  </label>
                  <input
                    type="text"
                    value={sd.activityHeading}
                    onChange={(e) => updateStudentDashboard({ activityHeading: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Label Tombol Lanjut Belajar
                  </label>
                  <input
                    type="text"
                    value={sd.activityCtaLabel}
                    onChange={(e) => updateStudentDashboard({ activityCtaLabel: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* 4. Teks Halaman Profil & Pesan Kosong Materi / Latihan / Ujian */}
            <div className="emboss-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  4. Teks Profil Siswa, Pencarian & Pesan Kosong
                </h3>
                <p className="text-xs text-slate-500">
                  Kustomisasi teks judul halaman Profil & Biodata serta pesan saat materi/latihan/ujian belum ada.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Judul Halaman Profil Siswa
                  </label>
                  <input
                    type="text"
                    value={sd.profilTitle}
                    onChange={(e) => updateStudentDashboard({ profilTitle: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Placeholder Cari Materi
                  </label>
                  <input
                    type="text"
                    value={sd.materiSearchPlaceholder}
                    onChange={(e) =>
                      updateStudentDashboard({ materiSearchPlaceholder: e.target.value })
                    }
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Subjudul Halaman Profil Siswa
                  </label>
                  <input
                    type="text"
                    value={sd.profilSubtitle}
                    onChange={(e) => updateStudentDashboard({ profilSubtitle: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Judul Kosong Materi
                  </label>
                  <input
                    type="text"
                    value={sd.materiEmptyTitle}
                    onChange={(e) => updateStudentDashboard({ materiEmptyTitle: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Judul Kosong Latihan Soal
                  </label>
                  <input
                    type="text"
                    value={sd.latihanEmptyTitle}
                    onChange={(e) => updateStudentDashboard({ latihanEmptyTitle: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Judul Kosong Ujian Terjadwal
                  </label>
                  <input
                    type="text"
                    value={sd.ujianEmptyTitle}
                    onChange={(e) => updateStudentDashboard({ ujianEmptyTitle: e.target.value })}
                    className="emboss-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === TAB IDENTITAS, LOGO & LABEL MENU === */}
        {activeTab === 'identitas' && (
          <div className="space-y-5">
            <div className="emboss-card rounded-3xl p-5 sm:p-6">
              <h3 className="mb-4 text-base font-extrabold text-slate-900">
                Branding, Logo & Teks Website (Live Sync)
              </h3>

              {/* Logo Section */}
              <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <ResolvedImage
                    fileRef={cms.logo}
                    alt="Logo LMS"
                    className="h-full w-full object-contain p-1"
                    fallback={<GraduationCap className="h-8 w-8 text-indigo-800" />}
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-xs font-extrabold text-slate-800">Logo LMS</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="emboss-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold">
                      <Upload className="h-3.5 w-3.5" /> Upload Gambar Logo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleLogoFileUpload}
                      />
                    </label>
                    <div className="flex flex-1 min-w-[200px] gap-1.5">
                      <input
                        type="text"
                        value={logoUrlInput}
                        onChange={(e) => setLogoUrlInput(e.target.value)}
                        placeholder="Atau tempel URL logo..."
                        className="emboss-input flex-1 rounded-xl px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleLogoUrlApply}
                        className="emboss-btn-soft rounded-xl px-3 py-1.5 text-xs font-bold"
                      >
                        Pakai URL
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Judul LMS</label>
                  <input
                    type="text"
                    value={cms.title}
                    onChange={(e) => updateCms((prev) => ({ ...prev, title: e.target.value }))}
                    className="emboss-input w-full rounded-xl px-3.5 py-2 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Subjudul LMS
                  </label>
                  <input
                    type="text"
                    value={cms.subtitle}
                    onChange={(e) => updateCms((prev) => ({ ...prev, subtitle: e.target.value }))}
                    className="emboss-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Teks Sambutan Halaman Login
                  </label>
                  <textarea
                    rows={3}
                    value={cms.welcomeText}
                    onChange={(e) =>
                      updateCms((prev) => ({ ...prev, welcomeText: e.target.value }))
                    }
                    className="emboss-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Teks Footer
                  </label>
                  <input
                    type="text"
                    value={cms.footerText}
                    onChange={(e) => updateCms((prev) => ({ ...prev, footerText: e.target.value }))}
                    className="emboss-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Label Menu */}
            <div className="emboss-card rounded-3xl p-5 sm:p-6">
              <h3 className="mb-4 text-base font-extrabold text-slate-900">
                Kustomisasi Label Menu Navigasi
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {menuLabelEntries.map(([key, caption]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">
                      {caption}
                    </label>
                    <input
                      type="text"
                      value={cms.menuLabels[key]}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          menuLabels: { ...prev.menuLabels, [key]: e.target.value },
                        }))
                      }
                      className="emboss-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* === TAB WARNA SEMUA ELEMEN === */}
        {activeTab === 'warna' && (
          <div className="space-y-5">
            <div className="emboss-card rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Preset Tema Lengkap (1-Klik)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mengubah seluruh warna di Login, Admin, Guru, dan Siswa secara instan & otomatis sinkron ke Cloud.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  <Cloud className="h-3.5 w-3.5" />
                  {syncStatus === 'synced'
                    ? 'Tersinkron ke Semua Dashboard'
                    : syncStatus === 'syncing'
                      ? 'Menyinkronkan...'
                      : 'Offline'}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      updateCms((prev) => ({ ...prev, colors: { ...preset.colors } }));
                      pushToast({
                        type: 'success',
                        title: `Tema "${preset.name}" diterapkan ke semua dashboard!`,
                      });
                    }}
                    className="emboss-btn-soft flex items-center justify-between rounded-2xl p-3 text-left"
                  >
                    <span className="text-xs font-extrabold">{preset.name}</span>
                    <div className="flex gap-1">
                      {[
                        preset.colors.background,
                        preset.colors.cardBg,
                        preset.colors.menuActiveBg,
                        preset.colors.accent,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          className="lms-preserve-color h-5 w-5 rounded-lg border border-slate-300 shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {colorSections.map((section) => (
              <div key={section.title} className="emboss-card rounded-3xl p-5 sm:p-6">
                <div className="mb-4 border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    {section.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">{section.desc}</p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {section.fields.map(([key, label]) => {
                    const hexVal = activeColors[key];
                    return (
                      <div
                        key={key}
                        className="emboss-inset flex items-center justify-between gap-3 rounded-2xl p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-800">{label}</p>
                          <p className="font-mono text-[11px] uppercase text-slate-500">{hexVal}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <input
                            type="color"
                            value={/^#[0-9a-fA-F]{6}$/.test(hexVal) ? hexVal : '#1e3a8a'}
                            onChange={(e) => handleUpdateColor(key, e.target.value)}
                            className="lms-preserve-color h-9 w-11 cursor-pointer rounded-xl border border-slate-300 bg-transparent p-0.5"
                          />
                          <input
                            type="text"
                            value={hexVal}
                            onChange={(e) => handleUpdateColor(key, e.target.value)}
                            className="emboss-input w-24 rounded-xl px-2.5 py-1.5 font-mono text-xs uppercase"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* === TAB BACKGROUND GAMBAR PER HALAMAN === */}
        {activeTab === 'background' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {bgPages.map((pg) => {
              const setting = cms.backgrounds[pg.key];
              return (
                <div key={pg.key} className="emboss-card rounded-3xl p-5 space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">{pg.label}</h4>
                      <p className="text-[11px] text-slate-500">{pg.desc}</p>
                    </div>
                    {setting.image && (
                      <button
                        type="button"
                        onClick={() =>
                          updateCms((prev) => ({
                            ...prev,
                            backgrounds: {
                              ...prev.backgrounds,
                              [pg.key]: { ...prev.backgrounds[pg.key], image: null },
                            },
                          }))
                        }
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Hapus background"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Mini Preview */}
                  <div className="relative h-28 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                    {setting.image ? (
                      <ResolvedImage
                        fileRef={setting.image}
                        alt={`BG ${pg.label}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Tanpa gambar latar (polos)
                      </div>
                    )}
                  </div>

                  {/* Upload / URL */}
                  <div className="flex flex-wrap gap-2">
                    <label className="emboss-btn-soft inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-indigo-800">
                      <Upload className="h-3.5 w-3.5" /> Unggah
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleBgUpload(pg.key, e)}
                      />
                    </label>
                    <input
                      type="text"
                      value={bgUrlInputs[pg.key]}
                      onChange={(e) =>
                        setBgUrlInputs((p) => ({ ...p, [pg.key]: e.target.value }))
                      }
                      placeholder="URL gambar..."
                      className="emboss-input flex-1 min-w-[120px] rounded-xl px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleBgUrlApply(pg.key)}
                      className="emboss-btn-primary rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      Set
                    </button>
                  </div>

                  {/* Opacity & Blur Sliders */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-600">
                        <span>Opacity</span>
                        <span className="font-mono">{setting.opacity}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={setting.opacity}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            backgrounds: {
                              ...prev.backgrounds,
                              [pg.key]: {
                                ...prev.backgrounds[pg.key],
                                opacity: Number(e.target.value),
                              },
                            },
                          }))
                        }
                        className="mt-1 w-full accent-indigo-700"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-600">
                        <span>Blur</span>
                        <span className="font-mono">{setting.blur}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={24}
                        value={setting.blur}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            backgrounds: {
                              ...prev.backgrounds,
                              [pg.key]: {
                                ...prev.backgrounds[pg.key],
                                blur: Number(e.target.value),
                              },
                            },
                          }))
                        }
                        className="mt-1 w-full accent-indigo-700"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* === TAB INFORMASI & GALERI PKBM YBTI (FULL EDIT / ADD / REORDER / DELETE) === */}
        {activeTab === 'galeri' && (
          <div className="space-y-5">
            {/* Pengaturan Header Bagian Informasi & Galeri di Dashboard Siswa */}
            <div className="emboss-card rounded-3xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Pengaturan Bagian Informasi & Galeri di Dashboard Siswa
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ubah judul bagian atau sembunyikan seluruh bagian Informasi & Galeri di Dashboard Siswa.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-800">
                  <input
                    type="checkbox"
                    checked={sd.showGallerySection}
                    onChange={(e) =>
                      updateStudentDashboard({ showGallerySection: e.target.checked })
                    }
                    className="rounded accent-indigo-700"
                  />
                  Tampilkan di Dashboard Siswa
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Judul Bagian (Default: Informasi & Galeri PKBM YBTI)
                  </label>
                  <input
                    type="text"
                    value={sd.gallerySectionTitle}
                    onChange={(e) =>
                      updateStudentDashboard({ gallerySectionTitle: e.target.value })
                    }
                    className="emboss-input w-full rounded-xl px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Subjudul / Keterangan Tambahan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={sd.gallerySectionSubtitle}
                    onChange={(e) =>
                      updateStudentDashboard({ gallerySectionSubtitle: e.target.value })
                    }
                    placeholder="Contoh: Kegiatan & info terbaru warga belajar..."
                    className="emboss-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Form Tambah / Edit Item Informasi & Galeri */}
            <form onSubmit={handleSubmitGalleryItem} className="emboss-card rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-900">
                  {editingGalleryId
                    ? 'Edit Item Informasi & Galeri'
                    : 'Tambah Foto Dokumentasi / Banner Informasi'}
                </h3>
                {editingGalleryId && (
                  <button
                    type="button"
                    onClick={resetGalleryForm}
                    className="emboss-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold"
                  >
                    <X className="h-3.5 w-3.5" /> Batal Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <input
                  type="text"
                  value={newGalTitle}
                  onChange={(e) => setNewGalTitle(e.target.value)}
                  placeholder="Judul dokumentasi / pengumuman *"
                  className="emboss-input rounded-xl px-3.5 py-2 text-sm font-semibold"
                />
                <input
                  type="text"
                  value={newGalBadge}
                  onChange={(e) => setNewGalBadge(e.target.value)}
                  placeholder="Badge (mis. Dokumentasi / Pengumuman)"
                  className="emboss-input rounded-xl px-3.5 py-2 text-sm"
                />
                <textarea
                  rows={2}
                  value={newGalCaption}
                  onChange={(e) => setNewGalCaption(e.target.value)}
                  placeholder="Deskripsi singkat banner..."
                  className="emboss-input rounded-xl px-3.5 py-2 text-sm md:col-span-2"
                />
                <div className="flex flex-wrap items-center gap-2 md:col-span-2">
                  <label className="emboss-btn-soft inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-indigo-800">
                    <Upload className="h-3.5 w-3.5" />
                    {newGalFileRef ? `Foto: ${newGalFileRef.name}` : 'Unggah Foto'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleGalleryUpload}
                    />
                  </label>
                  <input
                    type="text"
                    value={newGalUrl}
                    onChange={(e) => setNewGalUrl(e.target.value)}
                    placeholder="Atau tempel URL gambar baru..."
                    className="emboss-input flex-1 min-w-[180px] rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={newGalOnLogin}
                      onChange={(e) => setNewGalOnLogin(e.target.checked)}
                      className="rounded accent-indigo-700"
                    />
                    Tampil di Halaman Login
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={newGalOnDash}
                      onChange={(e) => setNewGalOnDash(e.target.checked)}
                      className="rounded accent-indigo-700"
                    />
                    Tampil di Dashboard Siswa
                  </label>
                </div>

                <button
                  type="submit"
                  className="emboss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                >
                  {editingGalleryId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {editingGalleryId ? 'Simpan Perubahan Item' : 'Tambah ke Informasi & Galeri'}
                </button>
              </div>
            </form>

            {/* Daftar Item Informasi & Galeri dengan Edit, Urutkan, Toggle, & Hapus */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {cms.gallery.map((g, idx) => (
                <div
                  key={g.id}
                  className={`emboss-card flex flex-col overflow-hidden rounded-3xl ${
                    editingGalleryId === g.id ? 'ring-2 ring-amber-500' : ''
                  }`}
                >
                  <div className="relative aspect-[16/9] bg-slate-200">
                    <ResolvedImage
                      fileRef={g.image}
                      alt={g.title}
                      className="h-full w-full object-cover"
                    />
                    {g.badge && (
                      <span className="lms-preserve-color absolute top-2.5 left-2.5 rounded-lg bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-white">
                        {g.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">{g.title}</h4>
                      <p className="mt-1 text-xs text-slate-500">{g.caption}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateCms((prev) => ({
                              ...prev,
                              gallery: prev.gallery.map((x) =>
                                x.id === g.id ? { ...x, showOnLogin: !x.showOnLogin } : x
                              ),
                            }))
                          }
                          className={`rounded-lg px-2 py-1 font-bold ${
                            g.showOnLogin
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          Login: {g.showOnLogin ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCms((prev) => ({
                              ...prev,
                              gallery: prev.gallery.map((x) =>
                                x.id === g.id
                                  ? { ...x, showOnDashboard: !x.showOnDashboard }
                                  : x
                              ),
                            }))
                          }
                          className={`rounded-lg px-2 py-1 font-bold ${
                            g.showOnDashboard
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          Siswa: {g.showOnDashboard ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveGallery(idx, -1)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                          title="Geser ke atas"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === cms.gallery.length - 1}
                          onClick={() => handleMoveGallery(idx, 1)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                          title="Geser ke bawah"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditGallery(g)}
                          className="rounded-lg p-1.5 text-indigo-700 hover:bg-indigo-50"
                          title="Edit item galeri"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingGalleryId === g.id) resetGalleryForm();
                            updateCms((prev) => ({
                              ...prev,
                              gallery: prev.gallery.filter((x) => x.id !== g.id),
                            }));
                          }}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Hapus galeri"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Sticky Real-Time Live Preview Column (4 cols) */}
      <div className="xl:col-span-4">
        <div className="emboss-card sticky top-20 overflow-hidden rounded-3xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Eye className="h-4 w-4 text-indigo-700" /> Live Preview Siswa
            </span>
            <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
              {syncStatus === 'syncing' ? 'Menyimpan...' : 'Otomatis Tersimpan'}
            </span>
          </div>

          {/* Miniature Rendered Student Portal */}
          <div
            className="lms-preserve-color relative overflow-hidden rounded-2xl border p-3.5 shadow-inner transition-colors"
            style={{
              backgroundColor: activeColors.background,
              color: activeColors.text,
              borderColor: activeColors.borderColor,
            }}
          >
            {cms.backgrounds.siswa.image && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <ResolvedImage
                  fileRef={cms.backgrounds.siswa.image}
                  alt="Preview Bg"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundColor: activeColors.background,
                    opacity: Math.max(0.15, 1 - cms.backgrounds.siswa.opacity / 100),
                  }}
                />
              </div>
            )}

            <div className="relative z-10 space-y-2.5">
              {/* Mini Header */}
              <div
                className="lms-preserve-color flex items-center gap-2.5 rounded-xl border p-2.5"
                style={{
                  backgroundColor: activeColors.headerBg,
                  borderColor: activeColors.borderColor,
                }}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <ResolvedImage
                    fileRef={cms.logo}
                    alt="Preview Logo"
                    className="h-full w-full object-contain p-0.5"
                    fallback={<GraduationCap className="h-5 w-5" />}
                  />
                </div>
                <div className="min-w-0">
                  <p
                    className="lms-preserve-color truncate text-xs font-extrabold"
                    style={{ color: activeColors.text }}
                  >
                    {cms.title}
                  </p>
                  <p
                    className="lms-preserve-color truncate text-[10px]"
                    style={{ color: activeColors.mutedText }}
                  >
                    {cms.subtitle}
                  </p>
                </div>
              </div>

              {/* Mini Pengumuman Siswa */}
              {sd.announcementEnabled && (sd.announcementTitle || sd.announcementText) && (
                <div
                  className="lms-preserve-color rounded-xl p-2.5 text-[10px]"
                  style={{
                    backgroundColor: sd.announcementBg || '#FEF3C7',
                    color: sd.announcementTextColor || '#92400E',
                  }}
                >
                  <p className="lms-preserve-color font-extrabold">{sd.announcementTitle}</p>
                  {sd.announcementText && (
                    <p className="lms-preserve-color line-clamp-2 opacity-90">
                      {sd.announcementText}
                    </p>
                  )}
                </div>
              )}

              {/* Hero Banner Siswa Preview */}
              {sd.showWelcomeBanner && (
                <div
                  className="lms-preserve-color rounded-2xl p-3 shadow-md"
                  style={{
                    background: `linear-gradient(135deg, ${sd.bannerFromColor || activeColors.gradFrom}, ${sd.bannerToColor || activeColors.gradTo})`,
                    color: sd.bannerTextColor || activeColors.buttonText,
                  }}
                >
                  <p className="lms-preserve-color text-[10px] font-bold opacity-90">
                    {sd.curriculumBadgePrefix}: Paket C
                  </p>
                  <p className="lms-preserve-color mt-0.5 text-xs font-extrabold">
                    {sd.greetingPrefix}, Nama Siswa!
                  </p>
                  <p className="lms-preserve-color mt-1 line-clamp-2 text-[10px] leading-relaxed opacity-95">
                    {sd.welcomeSubtitle}
                  </p>
                </div>
              )}

              {/* Mini Tabs Preview */}
              <div
                className="lms-preserve-color rounded-xl border p-2 text-[10px]"
                style={{
                  backgroundColor: activeColors.sidebarBg,
                  borderColor: activeColors.borderColor,
                }}
              >
                <div className="grid grid-cols-2 gap-1">
                  {sd.showTabStatistik && (
                    <span
                      className="lms-preserve-color truncate rounded-lg px-2 py-1 text-center font-bold"
                      style={{
                        backgroundColor: activeColors.menuActiveBg,
                        color: activeColors.menuActiveText,
                      }}
                    >
                      {sd.tabStatistikLabel}
                    </span>
                  )}
                  <span
                    className="lms-preserve-color truncate rounded-lg border px-2 py-1 text-center font-bold"
                    style={{
                      backgroundColor: activeColors.menuBoxBg,
                      color: activeColors.menuBoxText,
                      borderColor: activeColors.borderColor,
                    }}
                  >
                    {sd.tabMateriLabel}
                  </span>
                  {sd.showTabLatihan && (
                    <span
                      className="lms-preserve-color truncate rounded-lg border px-2 py-1 text-center font-bold"
                      style={{
                        backgroundColor: activeColors.menuBoxBg,
                        color: activeColors.menuBoxText,
                        borderColor: activeColors.borderColor,
                      }}
                    >
                      {sd.tabLatihanLabel}
                    </span>
                  )}
                  {sd.showTabUjian && (
                    <span
                      className="lms-preserve-color truncate rounded-lg border px-2 py-1 text-center font-bold"
                      style={{
                        backgroundColor: activeColors.menuBoxBg,
                        color: activeColors.menuBoxText,
                        borderColor: activeColors.borderColor,
                      }}
                    >
                      {sd.tabUjianLabel}
                    </span>
                  )}
                </div>
              </div>

              {/* Mini Card + Box Field Preview */}
              <div
                className="lms-preserve-color rounded-xl border p-2.5 space-y-2"
                style={{
                  backgroundColor: activeColors.cardBg,
                  borderColor: activeColors.borderColor,
                }}
              >
                <p
                  className="lms-preserve-color text-[10px] font-bold"
                  style={{ color: activeColors.text }}
                >
                  {sd.statPdfTitle}
                </p>
                <div
                  className="lms-preserve-color rounded-lg border px-2.5 py-1.5 text-[10px]"
                  style={{
                    backgroundColor: activeColors.inputBg,
                    color: activeColors.inputText,
                    borderColor: activeColors.inputBorder,
                  }}
                >
                  {sd.materiSearchPlaceholder}
                </div>
              </div>

              {/* Mini Informasi & Galeri Preview */}
              {sd.showGallerySection && (
                <div
                  className="lms-preserve-color rounded-xl border p-2.5"
                  style={{
                    backgroundColor: activeColors.cardBg,
                    borderColor: activeColors.borderColor,
                  }}
                >
                  <p
                    className="lms-preserve-color text-[10px] font-extrabold uppercase"
                    style={{ color: activeColors.mutedText }}
                  >
                    {sd.gallerySectionTitle}
                  </p>
                  <p
                    className="lms-preserve-color mt-0.5 text-[10px]"
                    style={{ color: activeColors.text }}
                  >
                    {cms.gallery.filter((g) => g.showOnDashboard).length} item tampil di Dashboard Siswa
                  </p>
                </div>
              )}

              <p
                className="lms-preserve-color pt-0.5 text-center text-[10px]"
                style={{ color: activeColors.mutedText }}
              >
                {cms.footerText}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
