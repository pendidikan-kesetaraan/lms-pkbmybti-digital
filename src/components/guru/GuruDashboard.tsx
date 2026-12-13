import React from 'react';
import { BookOpen, ShieldAlert } from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { AppShell, type NavItem } from '../shared/AppShell';
import { MaterialManager } from '../shared/MaterialManager';

/**
 * Dashboard Guru — Hak Akses Terbatas Secara Ketat:
 * Guru HANYA memiliki akses untuk menambahkan, melihat (visual preview), dan mengelola
 * Materi PDF atau Video (berbasis link) berdasarkan Jenjang A/B/C, Mapel, dan Materi Tentang.
 */
export const GuruDashboard: React.FC = () => {
  const { db } = useLms();
  const cms = db.cmsConfig;

  const navItems: NavItem[] = [
    {
      id: 'materi',
      label: cms.menuLabels.guruMateri,
      shortLabel: 'Materi',
      icon: <BookOpen className="h-5 w-5" />,
      badge: db.materials.length,
    },
  ];

  return (
    <AppShell
      roleBadge="Guru / Tutor"
      userTitle="Guru Pengajar PKBM YBTI"
      userSubtitle="Akses Khusus Pengelolaan Materi"
      navItems={navItems}
      activeNavId="materi"
      onSelectNav={() => undefined}
      pageBg={cms.backgrounds.guru}
    >
      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/80 px-4 py-3 text-xs text-indigo-900">
        <ShieldAlert className="h-4 w-4 shrink-0 text-indigo-700" />
        <p>
          <strong>Ruang Kerja Guru:</strong> Anda memiliki akses penuh untuk menambahkan dan mengelola materi pembelajaran <strong>PDF & Video (via Link)</strong> untuk Jenjang Paket A, Paket B, dan Paket C.
        </p>
      </div>

      <MaterialManager actorRole="guru" />
    </AppShell>
  );
};
