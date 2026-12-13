import React, { useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  ClipboardList,
  FolderCheck,
  KeyRound,
  Palette,
  UserCog,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { AppShell, type NavItem } from '../shared/AppShell';
import { MaterialManager } from '../shared/MaterialManager';
import { AdminMonitoringPanel } from './AdminMonitoringPanel';
import { AdminAccountManager } from './AdminAccountManager';
import { AdminBiodataDocsPanel } from './AdminBiodataDocsPanel';
import { AdminGradesPanel } from './AdminGradesPanel';
import { AdminAssessmentManager } from './AdminAssessmentManager';
import { AdminTokenSettings } from './AdminTokenSettings';
import { AdminCmsCustomizer } from './AdminCmsCustomizer';

type AdminTab =
  | 'monitoring'
  | 'akun'
  | 'biodata'
  | 'nilai'
  | 'materi'
  | 'soal'
  | 'token'
  | 'cms';

export const AdminDashboard: React.FC = () => {
  const { db } = useLms();
  const [activeTab, setActiveTab] = useState<AdminTab>('monitoring');

  const cms = db.cmsConfig;
  const draftCount = db.students.filter((s) => s.status === 'draft').length;

  const navItems: NavItem[] = [
    {
      id: 'monitoring',
      label: cms.menuLabels.adminMonitoring,
      shortLabel: 'Monitor',
      icon: <Activity className="h-5 w-5" />,
    },
    {
      id: 'akun',
      label: cms.menuLabels.adminAkun,
      shortLabel: 'Akun',
      icon: <UserCog className="h-5 w-5" />,
      badge: draftCount > 0 ? draftCount : undefined,
    },
    {
      id: 'biodata',
      label: cms.menuLabels.adminBiodata,
      shortLabel: 'Biodata',
      icon: <FolderCheck className="h-5 w-5" />,
    },
    {
      id: 'nilai',
      label: cms.menuLabels.adminNilai,
      shortLabel: 'Nilai',
      icon: <Award className="h-5 w-5" />,
    },
    {
      id: 'materi',
      label: cms.menuLabels.adminMateri,
      shortLabel: 'Materi',
      icon: <BookOpen className="h-5 w-5" />,
    },
    {
      id: 'soal',
      label: cms.menuLabels.adminSoal,
      shortLabel: 'Soal',
      icon: <ClipboardList className="h-5 w-5" />,
    },
    {
      id: 'token',
      label: cms.menuLabels.adminToken,
      shortLabel: 'Token',
      icon: <KeyRound className="h-5 w-5" />,
    },
    {
      id: 'cms',
      label: cms.menuLabels.adminCms,
      shortLabel: 'CMS',
      icon: <Palette className="h-5 w-5" />,
    },
  ];

  return (
    <AppShell
      roleBadge="Administrator"
      userTitle="Administrator PKBM YBTI"
      userSubtitle="Kontrol Penuh Sistem LMS"
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as AdminTab)}
      pageBg={cms.backgrounds.admin}
    >
      {activeTab === 'monitoring' && <AdminMonitoringPanel />}
      {activeTab === 'akun' && <AdminAccountManager />}
      {activeTab === 'biodata' && <AdminBiodataDocsPanel />}
      {activeTab === 'nilai' && <AdminGradesPanel />}
      {activeTab === 'materi' && <MaterialManager actorRole="admin" />}
      {activeTab === 'soal' && <AdminAssessmentManager />}
      {activeTab === 'token' && <AdminTokenSettings />}
      {activeTab === 'cms' && <AdminCmsCustomizer />}
    </AppShell>
  );
};
