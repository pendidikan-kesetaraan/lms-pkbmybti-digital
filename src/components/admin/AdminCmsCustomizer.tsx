import React, { useState } from 'react';
import {
  Eye,
  GraduationCap,
  Image as ImageIcon,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import type { CmsColors, CmsMenuLabels, StoredFileRef } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import { saveFileToIndexedDb } from '../../services/storage/indexedDb';
import { createId } from '../../utils/formatters';
import { ResolvedImage } from '../shared/StopMotionUI';

type CmsTab = 'identitas' | 'warna' | 'background' | 'galeri';
type BgPageKey = 'login' | 'siswa' | 'admin' | 'guru';

const COLOR_PRESETS: { name: string; colors: CmsColors }[] = [
  {
    name: 'Royal Navy & Gold (Default)',
    colors: {
      primary: '#0F172A',
      secondary: '#1E3A8A',
      accent: '#D97706',
      success: '#059669',
      background: '#F8FAFC',
      text: '#0F172A',
      gradFrom: '#1E3A8A',
      gradTo: '#312E81',
    },
  },
  {
    name: 'Emerald Scholar',
    colors: {
      primary: '#064E3B',
      secondary: '#047857',
      accent: '#D97706',
      success: '#10B981',
      background: '#F4FBF8',
      text: '#0F172A',
      gradFrom: '#065F46',
      gradTo: '#0F766E',
    },
  },
  {
    name: 'Crimson Prestige',
    colors: {
      primary: '#450A0A',
      secondary: '#991B1B',
      accent: '#CA8A04',
      success: '#059669',
      background: '#FDFBF9',
      text: '#1C1917',
      gradFrom: '#7F1D1D',
      gradTo: '#9A3412',
    },
  },
  {
    name: 'Ocean Sapphire',
    colors: {
      primary: '#0C4A6E',
      secondary: '#0369A1',
      accent: '#EA580C',
      success: '#059669',
      background: '#F5FAFF',
      text: '#0F172A',
      gradFrom: '#075985',
      gradTo: '#1D4ED8',
    },
  },
];

export const AdminCmsCustomizer: React.FC = () => {
  const { db, updateCms, resetCmsToDefault, pushToast } = useLms();
  const cms = db.cmsConfig;

  const [activeTab, setActiveTab] = useState<CmsTab>('identitas');
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [bgUrlInputs, setBgUrlInputs] = useState<Record<BgPageKey, string>>({
    login: '',
    siswa: '',
    admin: '',
    guru: '',
  });

  // New Gallery Form
  const [newGalTitle, setNewGalTitle] = useState('');
  const [newGalCaption, setNewGalCaption] = useState('');
  const [newGalBadge, setNewGalBadge] = useState('Informasi');
  const [newGalUrl, setNewGalUrl] = useState('');
  const [newGalFileRef, setNewGalFileRef] = useState<StoredFileRef | null>(null);
  const [newGalOnLogin, setNewGalOnLogin] = useState(true);
  const [newGalOnDash, setNewGalOnDash] = useState(true);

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
    e.target.value = '';
  };

  const handleAddGalleryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGalTitle.trim()) {
      pushToast({ type: 'error', title: 'Judul foto / banner wajib diisi.' });
      return;
    }
    const imageRef: StoredFileRef | null =
      newGalFileRef ||
      (newGalUrl.trim()
        ? {
            id: createId('gal_url'),
            name: 'gallery-image',
            mimeType: 'image/jpeg',
            size: 0,
            uploadedAt: new Date().toISOString(),
            source: 'url',
            url: newGalUrl.trim(),
          }
        : null);

    if (!imageRef) {
      pushToast({
        type: 'error',
        title: 'Unggah gambar atau masukkan URL gambar terlebih dahulu.',
      });
      return;
    }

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

    setNewGalTitle('');
    setNewGalCaption('');
    setNewGalUrl('');
    setNewGalFileRef(null);
    pushToast({ type: 'success', title: 'Item Galeri / Banner berhasil ditambahkan!' });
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

  const colorFields: [keyof CmsColors, string][] = [
    ['primary', 'Primary (Utama)'],
    ['secondary', 'Secondary (Aksen Utama)'],
    ['accent', 'Accent (Highlight/Gold)'],
    ['success', 'Success (Emerald)'],
    ['background', 'Latar Belakang'],
    ['text', 'Teks Utama'],
    ['gradFrom', 'Gradasi Awal'],
    ['gradTo', 'Gradasi Akhir'],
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
        {/* Top Bar + Reset Default */}
        <div className="emboss-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['identitas', 'Identitas, Logo & Menu', <Type key="i" className="h-4 w-4" />],
                ['warna', 'Palet Warna & Gradasi', <Palette key="w" className="h-4 w-4" />],
                ['background', 'Background Per Halaman', <ImageIcon key="b" className="h-4 w-4" />],
                ['galeri', 'Galeri & Banner', <Sparkles key="g" className="h-4 w-4" />],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all ${
                  activeTab === id
                    ? 'emboss-btn-primary text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Kembalikan seluruh pengaturan tampilan CMS (warna, teks, logo, background, galeri) ke default?'
                )
              ) {
                resetCmsToDefault();
                pushToast({
                  type: 'info',
                  title: 'Tampilan CMS berhasil di-reset ke Default!',
                });
              }
            }}
            className="emboss-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-rose-700"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset ke Default
          </button>
        </div>

        {/* === TAB 1: IDENTITAS, LOGO & LABEL MENU === */}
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
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Judul LMS
                  </label>
                  <input
                    type="text"
                    value={cms.title}
                    onChange={(e) =>
                      updateCms((prev) => ({ ...prev, title: e.target.value }))
                    }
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
                    onChange={(e) =>
                      updateCms((prev) => ({ ...prev, subtitle: e.target.value }))
                    }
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
                    onChange={(e) =>
                      updateCms((prev) => ({ ...prev, footerText: e.target.value }))
                    }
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

        {/* === TAB 2: PALET WARNA & GRADASI === */}
        {activeTab === 'warna' && (
          <div className="emboss-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Preset Tema Instan (1-Klik)
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      updateCms((prev) => ({ ...prev, colors: { ...preset.colors } }));
                      pushToast({
                        type: 'success',
                        title: `Tema "${preset.name}" diterapkan!`,
                      });
                    }}
                    className="emboss-btn-soft flex items-center justify-between rounded-2xl p-3 text-left"
                  >
                    <span className="text-xs font-extrabold text-slate-800">
                      {preset.name}
                    </span>
                    <div className="flex gap-1">
                      {[
                        preset.colors.gradFrom,
                        preset.colors.gradTo,
                        preset.colors.accent,
                        preset.colors.success,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          className="h-5 w-5 rounded-lg border border-white shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h3 className="mb-3 text-base font-extrabold text-slate-900">
                Pengaturan Warna Detail (Real-Time)
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {colorFields.map(([key, label]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-3"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-slate-800">{label}</p>
                      <p className="font-mono text-[11px] uppercase text-slate-500">
                        {cms.colors[key]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={cms.colors[key]}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            colors: { ...prev.colors, [key]: e.target.value },
                          }))
                        }
                        className="h-9 w-11 cursor-pointer rounded-xl border border-slate-200 bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        value={cms.colors[key]}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            colors: { ...prev.colors, [key]: e.target.value },
                          }))
                        }
                        className="emboss-input w-24 rounded-xl px-2.5 py-1.5 font-mono text-xs uppercase"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 3: BACKGROUND GAMBAR PER HALAMAN === */}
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

        {/* === TAB 4: GALERI FOTO & BANNER INFORMASI === */}
        {activeTab === 'galeri' && (
          <div className="space-y-5">
            <form onSubmit={handleAddGalleryItem} className="emboss-card rounded-3xl p-5 space-y-4">
              <h3 className="text-base font-extrabold text-slate-900">
                Tambah Foto Dokumentasi / Banner Informasi
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <input
                  type="text"
                  value={newGalTitle}
                  onChange={(e) => setNewGalTitle(e.target.value)}
                  placeholder="Judul dokumentasi / pengumuman *"
                  className="emboss-input rounded-xl px-3.5 py-2 text-sm"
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
                    {newGalFileRef ? `Terpilih: ${newGalFileRef.name}` : 'Unggah Foto'}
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
                    placeholder="Atau tempel URL gambar..."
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
                  <Plus className="h-4 w-4" /> Tambah ke Galeri
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {cms.gallery.map((g) => (
                <div
                  key={g.id}
                  className="emboss-card overflow-hidden rounded-3xl flex flex-col"
                >
                  <div className="relative aspect-[16/9] bg-slate-200">
                    <ResolvedImage
                      fileRef={g.image}
                      alt={g.title}
                      className="h-full w-full object-cover"
                    />
                    {g.badge && (
                      <span className="absolute top-2.5 left-2.5 rounded-lg bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-white">
                        {g.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">{g.title}</h4>
                      <p className="mt-1 text-xs text-slate-500">{g.caption}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
                      <div className="flex gap-2">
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
                          Dashboard: {g.showOnDashboard ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateCms((prev) => ({
                            ...prev,
                            gallery: prev.gallery.filter((x) => x.id !== g.id),
                          }))
                        }
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Hapus galeri"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
              <Eye className="h-4 w-4 text-indigo-700" /> Live Preview Real-Time
            </span>
            <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
              Otomatis Tersimpan
            </span>
          </div>

          {/* Miniature Rendered Portal */}
          <div
            className="relative overflow-hidden rounded-2xl border border-slate-200 p-4 shadow-inner transition-colors"
            style={{ backgroundColor: cms.colors.background, color: cms.colors.text }}
          >
            {/* Preview Login Background */}
            {cms.backgrounds.login.image && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <ResolvedImage
                  fileRef={cms.backgrounds.login.image}
                  alt="Preview Bg"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundColor: cms.colors.background,
                    opacity: Math.max(0.15, 1 - cms.backgrounds.login.opacity / 100),
                  }}
                />
              </div>
            )}

            <div className="relative z-10 space-y-3">
              {/* Brand header preview */}
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white bg-white shadow-sm">
                  <ResolvedImage
                    fileRef={cms.logo}
                    alt="Preview Logo"
                    className="h-full w-full object-contain p-0.5"
                    fallback={<GraduationCap className="h-5 w-5" />}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">{cms.title}</p>
                  <p className="truncate text-[10px] opacity-75">{cms.subtitle}</p>
                </div>
              </div>

              {/* Hero Gradient Preview */}
              <div
                className="rounded-2xl p-3.5 text-white shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${cms.colors.gradFrom}, ${cms.colors.gradTo})`,
                }}
              >
                <p className="text-[11px] font-bold opacity-90">Sambutan Portal</p>
                <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed opacity-95">
                  {cms.welcomeText}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <span
                    className="rounded-lg px-2.5 py-1 text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: cms.colors.accent }}
                  >
                    Tombol Aksen
                  </span>
                  <span
                    className="rounded-lg px-2.5 py-1 text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: cms.colors.success }}
                  >
                    Status Aktif
                  </span>
                </div>
              </div>

              {/* Mini Menu Preview */}
              <div className="rounded-xl bg-white/90 p-2.5 text-[11px] shadow-xs">
                <p className="mb-1.5 text-[10px] font-bold uppercase text-slate-400">
                  Preview Label Menu Siswa
                </p>
                <div className="flex gap-1.5">
                  <span
                    className="flex-1 truncate rounded-lg px-2 py-1 text-center font-bold text-white"
                    style={{ backgroundColor: cms.colors.secondary }}
                  >
                    {cms.menuLabels.siswaProfil}
                  </span>
                  <span className="flex-1 truncate rounded-lg bg-slate-100 px-2 py-1 text-center font-bold text-slate-700">
                    {cms.menuLabels.siswaRuangBelajar}
                  </span>
                </div>
              </div>

              <p className="pt-1 text-center text-[10px] opacity-70">{cms.footerText}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
