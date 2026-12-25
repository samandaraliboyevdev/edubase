const express = require('express');
const auth = require('../middleware/auth');
const Group = require('../models/Group');
const Subject = require('../models/Subject');

const router = express.Router();

function parseTime(rawTime) {
  if (!/^\d{4}$/.test(rawTime)) return null;
  const h1 = parseInt(rawTime.slice(0, 2), 10);
  const h2 = parseInt(rawTime.slice(2, 4), 10);
  if (h1 > 23 || h2 > 23 || h1 >= h2) return null;
  const s1 = `${String(h1).padStart(2, '0')}:00`;
  const s2 = `${String(h2).padStart(2, '0')}:00`;
  return { formattedTime: `${s1}-${s2}`, label: `${s1}-${s2}` };
}

router.get('/', auth, async (req, res) => {
  try {
    const groups = await Group.find({ userId: req.userId })
      .populate('subjectId', 'name')
      .sort({ createdAt: -1 });
    res.json(groups);
  } catch {
    res.status(500).json({ message: 'Failed to load groups' });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { subjectId, rawTime } = req.body;
    const subject = await Subject.findOne({ _id: subjectId, userId: req.userId });
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    const parsed = parseTime(rawTime);
    if (!parsed) {
      return res.status(400).json({ message: 'Enter valid 4-digit time (e.g. 1216)' });
    }

    const group = await Group.create({
      userId: req.userId,
      subjectId: subject._id,
      rawTime,
      formattedTime: parsed.formattedTime,
      name: `${subject.name} (${parsed.label})`
    });

    const populated = await group.populate('subjectId', 'name');
    res.status(201).json(populated);
  } catch {
    res.status(500).json({ message: 'Failed to create group' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { subjectId, rawTime } = req.body;
    const subject = await Subject.findOne({ _id: subjectId, userId: req.userId });
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    const parsed = parseTime(rawTime);
    if (!parsed) {
      return res.status(400).json({ message: 'Enter valid 4-digit time (e.g. 1216)' });
    }

    const updated = await Group.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      {
        subjectId: subject._id,
        rawTime,
        formattedTime: parsed.formattedTime,
        name: `${subject.name} (${parsed.label})`
      },
      { new: true }
    ).populate('subjectId', 'name');

    if (!updated) return res.status(404).json({ message: 'Group not found' });
    res.json(updated);
  } catch {
    res.status(500).json({ message: 'Failed to update group' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const deleted = await Group.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ message: 'Group not found' });
    res.json({ message: 'Group deleted' });
  } catch {
    res.status(500).json({ message: 'Failed to delete group' });
  }
});

module.exports = router;