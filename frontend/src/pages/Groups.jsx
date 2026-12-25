import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import api from '../api';
import ConfirmModal from '../components/ConfirmModal';

export default function Groups({ notify }) {
  const [groups, setGroups] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [rawTime, setRawTime] = useState('');
  const [editId, setEditId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const [gRes, sRes] = await Promise.all([api.get('/groups'), api.get('/subjects')]);
    setGroups(gRes.data);
    setSubjects(sRes.data);
  };

  useEffect(() => { load(); }, []);

  const selectedSubject = subjects.find(s => s._id === subjectId);
  const autoName =
    selectedSubject && rawTime.length === 4
      ? `${selectedSubject.name} (${rawTime.slice(0, 2)}:00-${rawTime.slice(2, 4)}:00)`
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/groups/${editId}`, { subjectId, rawTime });
        setEditId(null);
        notify('Group updated');
      } else {
        await api.post('/groups', { subjectId, rawTime });
        notify('Group created');
      }
      setSubjectId('');
      setRawTime('');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save group', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/groups/${deleteTarget._id}`);
      setDeleteTarget(null);
      notify('Group deleted');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to delete group', 'error');
    }
  };

  const fieldCls =
    'px-4 py-3 rounded-2xl bg-[#050e1f] border border-blue-950 hover:border-blue-800/60 focus:border-sky-400/60 focus:bg-[#091833] text-white placeholder-slate-500';

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white tracking-tight">Groups</h2>

      <form onSubmit={handleSubmit} className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select value={subjectId} onChange={e => setSubjectId(e.target.value)} required className={fieldCls}>
            <option value="">Subject</option>
            {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>

          <input
            type="text"
            maxLength={4}
            value={rawTime}
            onChange={e => setRawTime(e.target.value.replace(/\D/g, ''))}
            placeholder="1216"
            required
            className={fieldCls}
          />

          <motion.button
            type="submit"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.98 }}
            className="relative group px-6 py-3 rounded-2xl overflow-hidden bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 bg-[length:200%_100%] hover:bg-right transition-all duration-500 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-950/60 cursor-pointer"
          >
            <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            <FiPlus className="relative z-10" />
            <span className="relative z-10">{editId ? 'Save' : 'Create'}</span>
          </motion.button>
        </div>

        {autoName && (
          <div className="text-xs font-medium text-sky-300 px-1">
            {autoName}
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {groups.map(g => (
          <div key={g._id} className="rounded-2xl bg-[#050c1b]/95 border border-blue-900/50 p-5 flex items-center justify-between hover:border-sky-400/40">
            <div>
              <div className="font-semibold text-white">{g.name}</div>
              <div className="text-xs text-slate-400 mt-1">{g.formattedTime}</div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => { setEditId(g._id); setSubjectId(g.subjectId?._id || ''); setRawTime(g.rawTime); }}
                className="p-2.5 rounded-xl bg-[#091833] hover:bg-sky-500/20 text-sky-400 cursor-pointer"
              >
                <FiEdit2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(g)}
                className="p-2.5 rounded-xl bg-[#091833] hover:bg-rose-500/20 text-rose-400 cursor-pointer"
              >
                <FiTrash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Group"
        message={`Delete "${deleteTarget?.name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}