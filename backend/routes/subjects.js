const express = require('express');
const auth = require('../middleware/auth');
const Subject = require('../models/Subject');
const Group = require('../models/Group');

const router = express.Router();

const subjectNameRegex = /^[a-zA-Zа-яА-ЯёЁoʻOʻgʻGʻ'\s]{1,25}$/;

router.get('/', auth, async (req, res) => {
  try {
    const subjects = await Subject.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(subjects);
  } catch {
    res.status(500).json({ message: 'Failed to load subjects' });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    if (!subjectNameRegex.test(name)) {
      return res.status(400).json({ message: 'Subject name must be 1-25 letters' });
    }
    const subject = await Subject.create({ userId: req.userId, name });
    res.status(201).json(subject);
  } catch {
    res.status(500).json({ message: 'Failed to create subject' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    if (!subjectNameRegex.test(name)) {
      return res.status(400).json({ message: 'Subject name must be 1-25 letters' });
    }
    const updated = await Subject.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { name },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Subject not found' });
    res.json(updated);
  } catch {
    res.status(500).json({ message: 'Failed to update subject' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const deleted = await Subject.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ message: 'Subject not found' });
    await Group.deleteMany({ subjectId: deleted._id, userId: req.userId });
    res.json({ message: 'Subject deleted' });
  } catch {
    res.status(500).json({ message: 'Failed to delete subject' });
  }
});

module.exports = router;