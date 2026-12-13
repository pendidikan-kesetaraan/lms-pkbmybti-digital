import React from 'react';
import { LmsProvider, useLms } from './context/LmsContext';
import { LoginPage } from './components/auth/LoginPage';
import { StudentDashboard } from './components/student/StudentDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { GuruDashboard } from './components/guru/GuruDashboard';
import { ToastViewport } from './components/shared/StopMotionUI';

const LmsRouter: React.FC = () => {
  const { session, currentStudent } = useLms();

  if (!session) {
    return <LoginPage />;
  }

  if (session.role === 'admin') {
    return <AdminDashboard />;
  }

  if (session.role === 'guru') {
    return <GuruDashboard />;
  }

  if (session.role === 'siswa' && currentStudent) {
    return <StudentDashboard />;
  }

  return <LoginPage />;
};

export function App() {
  return (
    <LmsProvider>
      <LmsRouter />
      <ToastViewport />
    </LmsProvider>
  );
}

export default App;
