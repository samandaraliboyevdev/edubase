import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiSave, FiSearch, FiClock, FiX, FiCheckCircle } from 'react-icons/fi';
import api from '../api';

export default function Attendance({ notify }) {
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [groupId, setGroupId] = useState('all');
  const [search, setSearch] = useState('');

  const [groups, setGroups] = useState([]);
  const [rows, setRows] = useState([]);
  const [historyModal, setHistoryModal] = useState(null);

  const load = async () => {
    const [gRes, aRes] = await Promise.all([
      api.get('/groups'),
      api.get(`/attendance?date=${date}&groupId=${groupId}`)
    ]);
    setGroups(gRes.data);
    setRows(aRes.data);
  };

  useEffect(() => { load(); }, [date, groupId]);

  const setStatus = (studentId, status) => {
    setRows(prev => prev.map(r => r._id === studentId ? { ...r, status } : r));
  };

  const markAllPresent = () => {
    setRows(prev => prev.map(r => ({ ...r, status: 'keldi' })));
    notify('All marked present');
  };

  const handleSave = async () => {
    try {
      const items = rows.filter(r => r.status && r.groupId).map(r => ({
        studentId: r._id,
        groupId: r.groupId,
        status: r.status
      }));
      await api.post('/attendance/save', { date, items });
      notify('Attendance saved');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save attendance', 'error');
    }
  };

  const filtered = rows.filter(r => r.fullName.toLowerCase().includes(search.toLowerCase()));

  const statusMeta = {
    keldi: { label: 'Present', badge: 'bg-emerald-950/60 border-emerald-500/30 text-emerald-300' },
    kelmadi: { label: 'Absent', badge: 'bg-rose-950/50 border-rose-500/30 text-rose-300' },
    sababli: { label: 'Excused', badge: 'bg-amber-950/50 border-amber-500/30 text-amber-300' }
  };

  const fieldCls = 'px-4 py-2.5 rounded-2xl bg-[#050e1f] border border-blue-950 hover:border-blue-800/60 focus:border-sky-400/60 text-white text-sm';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-white tracking-tight">Attendance</h2>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={markAllPresent}
            className="px-4 py-2.5 rounded-2xl bg-[#091833] hover:bg-[#0e2247] border border-sky-500/25 text-sky-300 text-sm font-medium flex items-center gap-2 cursor-pointer"
          >
            <FiCheckCircle size={15} />
            <span>All Present</span>
          </button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSave}
            className="relative group px-5 py-2.5 rounded-2xl overflow-hidden bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 bg-[length:200%_100%] hover:bg-right transition-all duration-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-blue-950/60 cursor-pointer"
          >
            <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            <FiSave size={15} className="relative z-10" />
            <span className="relative z-10">Save</span>
          </motion.button>
        </div>
      </div>

      <div className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          className={fieldCls}
        />

        <select value={groupId} onChange={e => setGroupId(e.target.value)} className={fieldCls}>
          <option value="all">All Students</option>
          {groups.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}
        </select>

        <div className="relative">
          <FiSearch className="absolute left-4 top-3 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search"
            className={`${fieldCls} w-full pl-10 placeholder-slate-500`}
          />
        </div>
      </div>

      <div className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-blue-950 text-slate-400 text-xs uppercase">
              <th className="p-4">Student</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">History</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-950/70">
            {filtered.map(r => (
              <tr key={r._id} className="hover:bg-[#091833]/50">
                <td className="p-4">
                  <div className="font-semibold text-white">{r.fullName}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{r.groupName}</div>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'keldi', label: 'Present', active: 'bg-emerald-600/30 text-emerald-200 border-emerald-400/50' },
                      { id: 'kelmadi', label: 'Absent', active: 'bg-rose-600/30 text-rose-200 border-rose-400/50' },
                      { id: 'sababli', label: 'Excused', active: 'bg-amber-500/25 text-amber-200 border-amber-400/50' }
                    ].map(btn => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => setStatus(r._id, btn.id)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                          r.status === btn.id
                            ? btn.active
                            : 'bg-[#050e1f] text-slate-400 border-blue-950 hover:text-white'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => setHistoryModal(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#091833] hover:bg-sky-500/20 text-sky-400 text-xs font-medium cursor-pointer"
                  >
                    <FiClock />
                    <span>History</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-[28px] bg-[#050c1b]/95 border border-blue-900/50 p-6 max-h-[80vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-white">{historyModal.fullName}</h3>
              <button type="button" onClick={() => setHistoryModal(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <FiX size={18} />
              </button>
            </div>
            {historyModal.history.length === 0 ? (
              <p className="text-slate-400 text-sm">No attendance records yet.</p>
            ) : (
              <div className="space-y-2">
                {historyModal.history.map((h, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-2xl bg-[#050e1f] border border-blue-950">
                    <div>
                      <div className="text-sm font-semibold text-white">{h.date}</div>
                      <div className="text-xs text-slate-400">{h.groupName}</div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-xl border text-xs font-semibold ${statusMeta[h.status]?.badge || ''}`}>
                      {statusMeta[h.status]?.label || h.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}