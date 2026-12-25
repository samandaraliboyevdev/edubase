import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiUserPlus, FiEdit2, FiTrash2, FiX, FiCheck } from 'react-icons/fi';
import api from '../api';
import ConfirmModal from '../components/ConfirmModal';

export default function Students({ notify }) {
  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [filterGroup, setFilterGroup] = useState('all');

  const [namesText, setNamesText] = useState('');
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [editStudent, setEditStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const load = async () => {
    const [sRes, gRes] = await Promise.all([
      api.get(`/students?groupId=${filterGroup}`),
      api.get('/groups')
    ]);
    setStudents(sRes.data);
    setGroups(gRes.data);
    setSelectedIds([]);
  };

  useEffect(() => {
    load();
  }, [filterGroup]);

  const toggleGroup = (id) => {
    setSelectedGroups(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const toggleStudentSelect = (id) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const allSelected = students.length > 0 && selectedIds.length === students.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(students.map(s => s._id));
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/students', { namesText, groupIds: selectedGroups });
      setNamesText('');
      setSelectedGroups([]);
      notify('Student(s) added');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to add student(s)', 'error');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/students/${editStudent._id}`, {
        fullName: editStudent.fullName,
        groups: editStudent.groupIds
      });
      setEditStudent(null);
      notify('Student updated');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update student', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/students/${deleteTarget._id}`);
      setDeleteTarget(null);
      notify('Student deleted');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to delete student', 'error');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/students/bulk-delete', { ids: selectedIds });
      setBulkDeleteOpen(false);
      notify(`${selectedIds.length} student(s) deleted`);
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to delete selected students', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-white tracking-tight">Students</h2>
        <select
          value={filterGroup}
          onChange={e => setFilterGroup(e.target.value)}
          className="px-4 py-2.5 rounded-2xl bg-[#050c1b] border border-blue-950 text-white focus:border-sky-400/60"
        >
          <option value="all">All Students</option>
          {groups.map(g => (
            <option key={g._id} value={g._id}>{g.name}</option>
          ))}
        </select>
      </div>

      <form onSubmit={handleAdd} className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 p-4 space-y-4">
        <textarea
          rows={3}
          value={namesText}
          onChange={e => setNamesText(e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁoʻOʻgʻGʻ'\s\n]/g, ''))}
          placeholder="Enter student(s)"
          required
          className="w-full px-4 py-3 rounded-2xl bg-[#050e1f] border border-blue-950 hover:border-blue-800/60 focus:border-sky-400/60 focus:bg-[#091833] text-white placeholder-slate-500"
        />

        <div className="flex flex-wrap gap-2">
          {groups.map(g => {
            const active = selectedGroups.includes(g._id);
            return (
              <button
                type="button"
                key={g._id}
                onClick={() => toggleGroup(g._id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  active
                    ? 'bg-[#0b1c3a] text-sky-200 border-sky-400/45'
                    : 'bg-[#050e1f] text-slate-400 border-blue-950 hover:text-white'
                }`}
              >
                {g.name}
              </button>
            );
          })}
        </div>

        <motion.button
          type="submit"
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.98 }}
          className="relative group px-6 py-3 rounded-2xl overflow-hidden bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 bg-[length:200%_100%] hover:bg-right transition-all duration-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-blue-950/60 cursor-pointer"
        >
          <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <FiUserPlus className="relative z-10" />
          <span className="relative z-10">Add</span>
        </motion.button>
      </form>

      {students.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-2">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-[#050c1b] hover:bg-[#091833] border border-blue-900/50 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <span
              className={`w-4 h-4 rounded-md flex items-center justify-center border ${
                allSelected
                  ? 'bg-sky-500 border-sky-400 text-slate-950'
                  : 'bg-[#050e1f] border-blue-800/70 text-transparent'
              }`}
            >
              <FiCheck size={12} strokeWidth={3} />
            </span>
            <span>{allSelected ? 'Deselect All' : 'Select All'}</span>
          </button>

          {selectedIds.length > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={() => setBulkDeleteOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-semibold cursor-pointer"
            >
              <FiTrash2 size={14} />
              <span>Delete Selected ({selectedIds.length})</span>
            </motion.button>
          )}
        </div>
      )}

      <div className="rounded-3xl bg-[#050c1b]/95 border border-blue-900/50 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-blue-950 text-slate-400 text-xs uppercase">
              <th className="p-4 w-12">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className={`w-4 h-4 rounded-md flex items-center justify-center border cursor-pointer ${
                    allSelected
                      ? 'bg-sky-500 border-sky-400 text-slate-950'
                      : 'bg-[#050e1f] border-blue-800/70 text-transparent'
                  }`}
                >
                  <FiCheck size={12} strokeWidth={3} />
                </button>
              </th>
              <th className="p-4">Full Name</th>
              <th className="p-4">Groups</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-950/70">
            {students.map(s => {
              const checked = selectedIds.includes(s._id);
              return (
                <tr
                  key={s._id}
                  className={`transition-colors ${
                    checked ? 'bg-[#091833]/75' : 'hover:bg-[#091833]/40'
                  }`}
                >
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => toggleStudentSelect(s._id)}
                      className={`w-4 h-4 rounded-md flex items-center justify-center border cursor-pointer ${
                        checked
                          ? 'bg-sky-500 border-sky-400 text-slate-950'
                          : 'bg-[#050e1f] border-blue-800/70 text-transparent'
                      }`}
                    >
                      <FiCheck size={12} strokeWidth={3} />
                    </button>
                  </td>
                  <td className="p-4 font-semibold text-white">{s.fullName}</td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {s.groups.map(g => (
                        <span
                          key={g._id}
                          className="px-3 py-1 rounded-xl bg-[#091833] border border-sky-500/20 text-sky-300 text-xs font-medium"
                        >
                          {g.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditStudent({
                          _id: s._id,
                          fullName: s.fullName,
                          groupIds: s.groups.map(g => g._id)
                        })
                      }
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-md rounded-[28px] bg-[#050c1b]/95 border border-blue-900/50 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-white text-base">Edit Student</h3>
              <button
                type="button"
                onClick={() => setEditStudent(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <FiX size={18} />
              </button>
            </div>
            <input
              type="text"
              value={editStudent.fullName}
              onChange={e =>
                setEditStudent({
                  ...editStudent,
                  fullName: e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁoʻOʻgʻGʻ'\s]/g, '')
                })
              }
              required
              className="w-full px-4 py-3 rounded-2xl bg-[#050e1f] border border-blue-950 focus:border-sky-400/60 text-white"
            />
            <div className="flex flex-wrap gap-2">
              {groups.map(g => {
                const active = editStudent.groupIds.includes(g._id);
                return (
                  <button
                    type="button"
                    key={g._id}
                    onClick={() =>
                      setEditStudent({
                        ...editStudent,
                        groupIds: active
                          ? editStudent.groupIds.filter(x => x !== g._id)
                          : [...editStudent.groupIds, g._id]
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      active
                        ? 'bg-[#0b1c3a] text-sky-200 border-sky-400/45'
                        : 'bg-[#050e1f] text-slate-400 border-blue-950'
                    }`}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-sky-500 text-white font-semibold cursor-pointer"
            >
              Save
            </button>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Student"
        message={`Delete "${deleteTarget?.fullName}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        title="Delete Selected Students"
        message={`Delete ${selectedIds.length} selected student(s)?`}
        onConfirm={handleBulkDelete}
        onCancel={() => setBulkDeleteOpen(false)}
      />
    </div>
  );
}