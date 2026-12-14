import React, { useState } from 'react';
import { Award, BookOpen, ClipboardList, ShieldCheck } from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { AppShell, type NavItem } from '../shared/AppShell';
import { MaterialManager } from '../shared/MaterialManager';
import { AdminGradesPanel } from '../admin/AdminGradesPanel';
import { AdminAssessmentManager } from '../admin/AdminAssessmentManager';

type GuruTab = 'nilai' | 'materi' | 'soal';

/**
 * Dashboard Guru — Akses Penuh Pengajaran & Evaluasi:
 * 1. Hasil Ujian & Latihan (rekap, detail, ekspor CSV, cetak)
 * 2. Manajemen Materi (PDF & Video berbasis link per Jenjang Paket A/B/C)
 * 3. Manajemen Soal & Ujian (Latihan & Ujian Terjadwal Mode Bulk maupun PDF + LJK)
 */
export const GuruDashboard: React.FC = () => {
  const { db } = useLms();
  const [activeTab, setActiveTab] = useState<GuruTab>('materi');
  const cms = db.cmsConfig;

  const navItems: NavItem[] = [
    {
      id: 'nilai',
      label: cms.menuLabels.adminNilai,
      shortLabel: 'Nilai',
      icon: <Award className="h-5 w-5" />,
      badge: db.attempts.length || undefined,
    },
    {
      id: 'materi',
      label: cms.menuLabels.adminMateri || cms.menuLabels.guruMateri,
      shortLabel: 'Materi',
      icon: <BookOpen className="h-5 w-5" />,
      badge: db.materials.length || undefined,
    },
    {
      id: 'soal',
      label: cms.menuLabels.adminSoal,
      shortLabel: 'Soal & Ujian',
      icon: <ClipboardList className="h-5 w-5" />,
      badge: db.assessments.length || undefined,
    },
  ];

  return (
    <AppShell
      roleBadge="Guru / Tutor"
      userTitle="Guru Pengajar PKBM YBTI"
      userSubtitle="Materi, Soal & Ujian, serta Hasil Nilai"
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as GuruTab)}
      pageBg={cms.backgrounds.guru}
    >
      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/80 px-4 py-3 text-xs text-indigo-900">
        <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-700" />
        <p>
          <strong>Ruang Kerja Guru:</strong> Anda memiliki akses penuh untuk mengelola{' '}
          <strong>Hasil Ujian & Latihan</strong>, <strong>Manajemen Materi</strong>, serta{' '}
          <strong>Manajemen Soal & Ujian</strong> untuk Jenjang Paket A, Paket B, dan Paket C.
        </p>
      </div>

      {activeTab === 'nilai' && <AdminGradesPanel />}
      {activeTab === 'materi' && <MaterialManager actorRole="guru" />}
      {activeTab === 'soal' && <AdminAssessmentManager />}
    </AppShell>
  );
};
