const express = require('express');
const auth = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Group = require('../models/Group');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const { groupId } = req.query;

    const studentFilter = { userId: req.userId };
    if (groupId && groupId !== 'all') {
      studentFilter.groups = groupId;
    }

    const students = await Student.find(studentFilter).populate('groups', 'name').sort({ fullName: 1 });
    const dayRecords = await Attendance.find({ userId: req.userId, date });
    const allRecords = await Attendance.find({ userId: req.userId }).sort({ date: -1 });
    const groups = await Group.find({ userId: req.userId });
    const groupMap = new Map(groups.map(g => [String(g._id), g.name]));

    const rows = students.map(s => {
      const targetGroup =
        groupId && groupId !== 'all'
          ? s.groups.find(g => String(g._id) === String(groupId))
          : s.groups[0];

      const dayRec = dayRecords.find(
        r =>
          String(r.studentId) === String(s._id) &&
          (!targetGroup || String(r.groupId) === String(targetGroup._id))
      );

      const history = allRecords
        .filter(r => String(r.studentId) === String(s._id))
        .map(r => ({
          date: r.date,
          status: r.status,
          groupName: groupMap.get(String(r.groupId)) || 'Group'
        }));

      return {
        _id: s._id,
        fullName: s.fullName,
        groupId: targetGroup?._id || null,
        groupName: targetGroup?.name || 'No group',
        status: dayRec ? dayRec.status : null,
        history
      };
    });

    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Failed to load attendance' });
  }
});

router.post('/save', auth, async (req, res) => {
  try {
    const { date, items } = req.body;
    if (!date || !Array.isArray(items)) {
      return res.status(400).json({ message: 'Invalid attendance payload' });
    }

    for (const item of items) {
      if (!item.studentId || !item.groupId || !item.status) continue;
      await Attendance.findOneAndUpdate(
        {
          userId: req.userId,
          studentId: item.studentId,
          groupId: item.groupId,
          date
        },
        { $set: { status: item.status } },
        { upsert: true, new: true }
      );
    }

    res.json({ message: 'Attendance saved' });
  } catch {
    res.status(500).json({ message: 'Failed to save attendance' });
  }
});

module.exports = router;