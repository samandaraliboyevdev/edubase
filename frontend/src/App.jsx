import React, { useState, useRef, useEffect } from 'react';
import Auth from './pages/Auth';
import Sidebar from './components/Sidebar';
import Overview from './pages/Overview';
import Subjects from './pages/Subjects';
import Groups from './pages/Groups';
import Students from './pages/Students';
import Payments from './pages/Payments';
import Attendance from './pages/Attendance';
import ConfirmModal from './components/ConfirmModal';
import Toast from './components/Toast';

const tabTitles = {
  overview: 'OVERVIEW',
  subjects: 'SUBJECTS',
  groups: 'GROUPS',
  students: 'STUDENTS',
  payments: 'PAYMENTS',
  attendance: 'ATTENDANCE'
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [activeTab, setActiveTab] = useState('overview');
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    document.title = `Edu Base | ${tabTitles[activeTab] || 'Overview'}`;
  }, [token, activeTab]);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), 2600);
  };

  if (!token) {
    return (
      <>
        <Auth onAuthSuccess={() => setToken(localStorage.getItem('token'))} notify={notify} />
        <Toast toast={toast} />
      </>
    );
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setLogoutOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#02060f] text-slate-100">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogoutClick={() => setLogoutOpen(true)}
      />

      <main className="flex-1 p-5 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
        {activeTab === 'overview' && <Overview />}
        {activeTab === 'subjects' && <Subjects notify={notify} />}
        {activeTab === 'groups' && <Groups notify={notify} />}
        {activeTab === 'students' && <Students notify={notify} />}
        {activeTab === 'payments' && <Payments notify={notify} />}
        {activeTab === 'attendance' && <Attendance notify={notify} />}
      </main>

      <ConfirmModal
        open={logoutOpen}
        title="Logout"
        message="Sign out of your account?"
        confirmText="Logout"
        onConfirm={handleLogout}
        onCancel={() => setLogoutOpen(false)}
      />

      <Toast toast={toast} />
    </div>
  );
}