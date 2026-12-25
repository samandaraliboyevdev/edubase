import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import api from '../api';
import ConfirmModal from '../components/ConfirmModal';

export default function Subjects({ notify }) {
  const [subjects, setSubjects] = useState([]);
  const [name, setName] = useState('');
  const [editId, setEditId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const { data } = await api.get('/subjects');
    setSubjects(data);
  };

  useEffect(() => { load(); }, []);

  const handleChange = (v) => setName(v.replace(/[^a-zA-Zа-яА-ЯёЁoʻOʻgʻGʻ'\s]/g, '').slice(0, 25));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/subjects/${editId}`, { name });
        setEditId(null);
        notify('Subject updated');
      } else {
        await api.post('/subjects', { name });
        notify('Subject created');
      }
      setName('');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save subject', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/subjects/${deleteTarget._id}`);
      setDeleteTarget(null);
      notify('Subject deleted');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to delete subject', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white tracking-tight">Subjects</h2>

      <form onSubmit={handleSubmit} className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={name}
          onChange={e => handleChange(e.target.value)}
          placeholder="Subject"
          required
          className="flex-1 px-4 py-3 rounded-2xl bg-[#050e1f] border border-blue-950 hover:border-blue-800/60 focus:border-sky-400/60 focus:bg-[#091833] text-white placeholder-slate-500"
        />
        <motion.button
          type="submit"
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.98 }}
          className="relative group px-6 py-3 rounded-2xl overflow-hidden bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 bg-[length:200%_100%] hover:bg-right transition-all duration-500 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-950/60 cursor-pointer"
        >
          <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <FiPlus className="relative z-10" />
          <span className="relative z-10">{editId ? 'Save' : 'Add'}</span>
        </motion.button>
        {editId && (
          <button
            type="button"
            onClick={() => { setEditId(null); setName(''); }}
            className="px-4 py-3 rounded-2xl bg-[#091833] hover:bg-[#0e2247] border border-blue-950 text-slate-300 font-medium cursor-pointer"
          >
            Cancel
          </button>
        )}
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {subjects.map(s => (
          <div key={s._id} className="rounded-2xl bg-[#050c1b]/95 border border-blue-900/50 p-5 flex items-center justify-between hover:border-sky-400/40">
            <span className="font-semibold text-white">{s.name}</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => { setEditId(s._id); setName(s.name); }}
                className="p-2.5 rounded-xl bg-[#091833] hover:bg-sky-500/20 text-sky-400 cursor-pointer"
              >
                <FiEdit2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(s)}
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
        title="Delete Subject"
        message={`Delete "${deleteTarget?.name}" and its groups?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}