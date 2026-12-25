import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiBook, FiLayers, FiUsers, FiCreditCard, FiCheckSquare } from 'react-icons/fi';
import api from '../api';

export default function Overview() {
  const [stats, setStats] = useState({
    subjects: 0,
    groups: 0,
    students: 0,
    paidRatio: '0%',
    presentRatio: '0%'
  });

  useEffect(() => {
    const load = async () => {
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const [sRes, gRes, stRes, pRes, aRes] = await Promise.all([
        api.get('/subjects'),
        api.get('/groups'),
        api.get('/students'),
        api.get(`/payments?year=${now.getFullYear()}&month=${now.getMonth() + 1}`),
        api.get(`/attendance?date=${dateStr}`)
      ]);

      const totalSubs = pRes.data.reduce((acc, r) => acc + r.subjectStatuses.length, 0);
      const paidSubs = pRes.data.reduce((acc, r) => acc + r.subjectStatuses.filter(x => x.paid).length, 0);
      const paidPct = totalSubs ? `${Math.round((paidSubs / totalSubs) * 100)}%` : '0%';

      const markedAtt = aRes.data.filter(r => r.status);
      const presentAtt = markedAtt.filter(r => r.status === 'keldi').length;
      const attPct = markedAtt.length ? `${Math.round((presentAtt / markedAtt.length) * 100)}%` : '0%';

      setStats({
        subjects: sRes.data.length,
        groups: gRes.data.length,
        students: stRes.data.length,
        paidRatio: paidPct,
        presentRatio: attPct
      });
    };
    load();
  }, []);

  const cards = [
    { label: 'Subjects', val: stats.subjects, icon: FiBook },
    { label: 'Groups', val: stats.groups, icon: FiLayers },
    { label: 'Students', val: stats.students, icon: FiUsers },
    { label: 'Monthly Paid', val: stats.paidRatio, icon: FiCreditCard },
    { label: 'Today Present', val: stats.presentRatio, icon: FiCheckSquare }
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white tracking-tight">Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map(({ label, val, icon: Icon }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.04 }}
            className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 p-5 hover:border-sky-400/40"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#091833] border border-sky-500/20 text-sky-400 flex items-center justify-center mb-4">
              <Icon size={18} />
            </div>
            <div className="text-2xl font-bold text-white font-mono">{val}</div>
            <div className="text-xs text-slate-400 mt-1">{label}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}