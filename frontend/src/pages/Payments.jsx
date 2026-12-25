import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiCheck, FiX, FiClock, FiSave } from 'react-icons/fi';
import api from '../api';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function Payments({ notify }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [groupId, setGroupId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [groups, setGroups] = useState([]);
  const [rows, setRows] = useState([]);
  const [historyStudentId, setHistoryStudentId] = useState(null);
  const [pendingChanges, setPendingChanges] = useState({});
  const [saving, setSaving] = useState(false);

  const load = async (preservePending = false) => {
    try {
      const [gRes, pRes] = await Promise.all([
        api.get('/groups'),
        api.get(`/payments?year=${year}&month=${month}&groupId=${groupId}`)
      ]);
      setGroups(gRes.data || []);

      let fetchedRows = pRes.data || [];

      if (preservePending && Object.keys(pendingChanges).length > 0) {
        fetchedRows = fetchedRows.map((r) => {
          const nextStatuses = r.subjectStatuses.map((sub) => {
            const k = `${r._id}_${sub.subjectId}_${year}_${month}`;
            return pendingChanges[k] ? { ...sub, paid: pendingChanges[k].paid } : sub;
          });

          const nextHistory = r.history.map((h) => {
            const k = `${r._id}_${h.subjectId}_${h.year}_${h.month}`;
            return pendingChanges[k] ? { ...h, paid: pendingChanges[k].paid } : h;
          });

          return { ...r, subjectStatuses: nextStatuses, history: nextHistory };
        });
      } else {
        setPendingChanges({});
      }

      setRows(fetchedRows);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load payments', 'error');
    }
  };

  useEffect(() => {
    load(false);
  }, [year, month, groupId]);

  const togglePayment = (studentId, subjectId, targetYear, targetMonth, currentPaid) => {
    const newPaid = !currentPaid;
    const sid = String(studentId);
    const subId = String(subjectId);
    const yNum = Number(targetYear);
    const mNum = Number(targetMonth);
    const key = `${sid}_${subId}_${yNum}_${mNum}`;

    setRows((prev) =>
      prev.map((r) => {
        if (String(r._id) !== sid) return r;

        const updatedStatuses =
          yNum === Number(year) && mNum === Number(month)
            ? r.subjectStatuses.map((sub) =>
                String(sub.subjectId) === subId ? { ...sub, paid: newPaid } : sub
              )
            : r.subjectStatuses;

        const updatedHistory = r.history.map((h) =>
          String(h.subjectId) === subId &&
          Number(h.year) === yNum &&
          Number(h.month) === mNum
            ? { ...h, paid: newPaid }
            : h
        );

        return {
          ...r,
          subjectStatuses: updatedStatuses,
          history: updatedHistory
        };
      })
    );

    setPendingChanges((prev) => ({
      ...prev,
      [key]: {
        studentId: sid,
        subjectId: subId,
        year: yNum,
        month: mNum,
        paid: newPaid
      }
    }));
  };

  const handleSave = async () => {
    const items = Object.values(pendingChanges);
    if (items.length === 0) {
      notify('No changes to save');
      return;
    }

    setSaving(true);
    try {
      await api.post('/payments/save', { items });
      notify('Payments saved');
      await load(false);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save payments', 'error');
    } finally {
      setSaving(false);
    }
  };

  const activeHistoryRow = rows.find((r) => String(r._id) === String(historyStudentId)) || null;
  const pendingCount = Object.keys(pendingChanges).length;

  const filtered = rows.filter((r) => {
    if (statusFilter === 'paid') {
      return r.subjectStatuses.length > 0 && r.subjectStatuses.every((s) => s.paid);
    }
    if (statusFilter === 'unpaid') {
      return r.subjectStatuses.some((s) => !s.paid);
    }
    return true;
  });

  const selCls =
    'px-3.5 py-2.5 rounded-2xl bg-[#050e1f] border border-blue-950 hover:border-blue-800/60 focus:border-sky-400/60 text-white text-sm';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-white tracking-tight">Payments</h2>

        <motion.button
          type="button"
          disabled={saving}
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          className="relative group px-5 py-2.5 rounded-2xl overflow-hidden bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 bg-[length:200%_100%] hover:bg-right transition-all duration-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-blue-950/60 disabled:opacity-50 cursor-pointer"
        >
          <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <FiSave size={15} className="relative z-10" />
          <span className="relative z-10">
            {saving ? 'Saving...' : pendingCount > 0 ? `Save (${pendingCount})` : 'Save'}
          </span>
        </motion.button>
      </div>

      <div className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <select value={year} onChange={(e) => setYear(+e.target.value)} className={selCls}>
          {[2024, 2025, 2026, 2027, 2028].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <select value={month} onChange={(e) => setMonth(+e.target.value)} className={selCls}>
          {months.map((m, i) => (
            <option key={i} value={i + 1}>{m}</option>
          ))}
        </select>

        <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className={selCls}>
          <option value="all">All Groups</option>
          {groups.map((g) => (
            <option key={g._id} value={g._id}>{g.name}</option>
          ))}
        </select>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selCls}>
          <option value="all">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>
      </div>

      <div className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-blue-950 text-slate-400 text-xs uppercase">
              <th className="p-4">Student</th>
              <th className="p-4">Subjects ({months[month - 1]} {year})</th>
              <th className="p-4 text-right">History</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-950/70">
            {filtered.map((r) => (
              <tr key={r._id} className="hover:bg-[#091833]/50">
                <td className="p-4">
                  <div className="font-semibold text-white">{r.fullName}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{r.groups.join(' · ')}</div>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-2">
                    {r.subjectStatuses.map((sub) => (
                      <button
                        type="button"
                        key={sub.subjectId}
                        onClick={() => togglePayment(r._id, sub.subjectId, year, month, sub.paid)}
                        className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                          sub.paid
                            ? 'bg-emerald-950/50 border-emerald-500/35 text-emerald-300 hover:bg-emerald-900/50'
                            : 'bg-rose-950/40 border-rose-500/30 text-rose-300 hover:bg-rose-900/40'
                        }`}
                      >
                        {sub.paid ? <FiCheck /> : <FiX />}
                        <span>{sub.subjectName}</span>
                      </button>
                    ))}
                  </div>
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => setHistoryStudentId(r._id)}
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

      {activeHistoryRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-[28px] bg-[#050c1b]/95 border border-blue-900/50 p-6 max-h-[80vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-white">{activeHistoryRow.fullName}</h3>
              <button
                type="button"
                onClick={() => setHistoryStudentId(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <FiX size={18} />
              </button>
            </div>

            {activeHistoryRow.history.length === 0 ? (
              <p className="text-slate-400 text-sm">No subjects assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {activeHistoryRow.history.map((h) => (
                  <div
                    key={h.key}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#050e1f] border border-blue-950"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{h.subjectName}</div>
                      <div className="text-xs text-slate-400">
                        {months[h.month - 1]} {h.year}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        togglePayment(activeHistoryRow._id, h.subjectId, h.year, h.month, h.paid)
                      }
                      className={`px-3 py-1 rounded-xl border text-xs font-semibold cursor-pointer ${
                        h.paid
                          ? 'bg-emerald-950/60 border-emerald-500/35 text-emerald-300 hover:bg-emerald-900/50'
                          : 'bg-rose-950/40 border-rose-500/30 text-rose-300 hover:bg-rose-900/40'
                      }`}
                    >
                      {h.paid ? 'Paid' : 'Unpaid'}
                    </button>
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