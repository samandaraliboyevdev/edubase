const express = require('express');
const auth = require('../middleware/auth');
const Student = require('../models/Student');

const router = express.Router();

const nameRegex = /^[a-zA-Zа-яА-ЯёЁoʻOʻgʻGʻ'\s]{2,60}$/;

router.get('/', auth, async (req, res) => {
  try {
    const { groupId } = req.query;
    const filter = { userId: req.userId };
    if (groupId && groupId !== 'all') {
      filter.groups = groupId;
    }
    const students = await Student.find(filter).populate('groups', 'name').sort({ fullName: 1 });
    res.json(students);
  } catch {
    res.status(500).json({ message: 'Failed to load students' });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { namesText, groupIds = [] } = req.body;
    const lines = (namesText || '')
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean);

    if (!lines.length) {
      return res.status(400).json({ message: 'Enter at least one student name' });
    }

    for (const line of lines) {
      if (!nameRegex.test(line)) {
        return res.status(400).json({ message: `Invalid name: "${line}"` });
      }
    }

    const docs = lines.map(fullName => ({
      userId: req.userId,
      fullName,
      groups: groupIds
    }));

    const created = await Student.insertMany(docs);
    res.status(201).json(created);
  } catch {
    res.status(500).json({ message: 'Failed to add student(s)' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const fullName = (req.body.fullName || '').trim();
    const groups = req.body.groups || [];
    if (!nameRegex.test(fullName)) {
      return res.status(400).json({ message: 'Invalid student name' });
    }

    const updated = await Student.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { fullName, groups },
      { new: true }
    ).populate('groups', 'name');

    if (!updated) return res.status(404).json({ message: 'Student not found' });
    res.json(updated);
  } catch {
    res.status(500).json({ message: 'Failed to update student' });
  }
});

router.post('/bulk-delete', auth, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || !ids.length) {
      return res.status(400).json({ message: 'No students selected' });
    }
    await Student.deleteMany({ _id: { $in: ids }, userId: req.userId });
    res.json({ message: 'Selected students deleted' });
  } catch {
    res.status(500).json({ message: 'Failed to delete selected students' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const deleted = await Student.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ message: 'Student not found' });
    res.json({ message: 'Student deleted' });
  } catch {
    res.status(500).json({ message: 'Failed to delete student' });
  }
});

module.exports = router;