import React from 'react';
import { motion } from 'framer-motion';
import { FiPieChart, FiBook, FiLayers, FiUsers, FiCreditCard, FiCheckSquare, FiLogOut } from 'react-icons/fi';

export default function Sidebar({ activeTab, setActiveTab, onLogoutClick }) {
  const menu = [
    { id: 'overview', label: 'Overview', icon: FiPieChart },
    { id: 'subjects', label: 'Subjects', icon: FiBook },
    { id: 'groups', label: 'Groups', icon: FiLayers },
    { id: 'students', label: 'Students', icon: FiUsers },
    { id: 'payments', label: 'Payments', icon: FiCreditCard },
    { id: 'attendance', label: 'Attendance', icon: FiCheckSquare }
  ];

  return (
    <aside className="w-full md:w-64 bg-[#040914]/95 border-b md:border-b-0 md:border-r border-blue-950/90 flex flex-col justify-between p-4 shrink-0">
      <div>
        <div className="flex items-center justify-center md:justify-start px-2.5 py-3 mb-6">
          <span className="font-bold text-lg text-white tracking-[0.2em]">EDU BASE</span>
        </div>

        <nav className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
          {menu.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-medium whitespace-nowrap cursor-pointer ${
                  active ? 'text-sky-200' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-2xl bg-[#091833] border border-sky-400/30"
                  />
                )}
                <Icon size={17} className={`relative z-10 ${active ? 'text-sky-400' : ''}`} />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={onLogoutClick}
        className="mt-3 md:mt-0 flex items-center justify-center md:justify-start gap-3 px-4 py-2.5 rounded-2xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 cursor-pointer"
      >
        <FiLogOut size={17} />
        <span>Logout</span>
      </button>
    </aside>
  );
}