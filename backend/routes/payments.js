const express = require('express');
const auth = require('../middleware/auth');
const Payment = require('../models/Payment');
const Student = require('../models/Student');

const router = express.Router();

function compareYM(y1, m1, y2, m2) {
  if (y1 !== y2) return y1 - y2;
  return m1 - m2;
}

function buildMonthsList(createdAt, selectedYear, selectedMonth) {
  const startDate = new Date(createdAt || Date.now());
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;

  let startY = startDate.getFullYear();
  let startM = startDate.getMonth() + 1;

  if (compareYM(selectedYear, selectedMonth, startY, startM) < 0) {
    startY = selectedYear;
    startM = selectedMonth;
  }

  let endY = curY;
  let endM = curM;
  if (compareYM(selectedYear, selectedMonth, endY, endM) > 0) {
    endY = selectedYear;
    endM = selectedMonth;
  }

  const list = [];
  let y = startY;
  let m = startM;
  let guard = 0;

  while (compareYM(y, m, endY, endM) <= 0 && guard < 240) {
    list.push({ year: y, month: m });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    guard += 1;
  }

  return list.reverse();
}

router.get('/', auth, async (req, res) => {
  try {
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();
    const month = parseInt(req.query.month, 10) || (new Date().getMonth() + 1);
    const { groupId } = req.query;

    const filter = { userId: req.userId };
    if (groupId && groupId !== 'all') {
      filter.groups = groupId;
    }

    const students = await Student.find(filter)
      .populate({
        path: 'groups',
        populate: { path: 'subjectId' }
      })
      .sort({ fullName: 1 });

    const payments = await Payment.find({ userId: req.userId });

    const paidMap = new Map();
    payments.forEach((p) => {
      if (p.paid) {
        const key = `${String(p.studentId)}_${String(p.subjectId)}_${p.year}_${p.month}`;
        paidMap.set(key, true);
      }
    });

    const data = students.map((s) => {
      const studentIdStr = String(s._id);

      const uniqueSubjects = [];
      const seenSubjects = new Set();

      (s.groups || []).forEach((g) => {
        const sub = g?.subjectId;
        if (sub && sub._id) {
          const subIdStr = String(sub._id);
          if (!seenSubjects.has(subIdStr)) {
            seenSubjects.add(subIdStr);
            uniqueSubjects.push({
              _id: subIdStr,
              name: sub.name
            });
          }
        }
      });

      const isPaid = (subIdStr, y, m) =>
        Boolean(paidMap.get(`${studentIdStr}_${subIdStr}_${y}_${m}`));

      const subjectStatuses = uniqueSubjects.map((sub) => ({
        subjectId: sub._id,
        subjectName: sub.name,
        paid: isPaid(sub._id, year, month)
      }));

      const monthsList = buildMonthsList(s.createdAt, year, month);
      const history = [];

      monthsList.forEach(({ year: hy, month: hm }) => {
        uniqueSubjects.forEach((sub) => {
          history.push({
            key: `${studentIdStr}_${sub._id}_${hy}_${hm}`,
            subjectId: sub._id,
            subjectName: sub.name,
            year: hy,
            month: hm,
            paid: isPaid(sub._id, hy, hm)
          });
        });
      });

      return {
        _id: studentIdStr,
        fullName: s.fullName,
        groups: (s.groups || []).map((g) => g.name).filter(Boolean),
        subjectStatuses,
        history
      };
    });

    res.json(data);
  } catch {
    res.status(500).json({ message: 'Failed to load payments' });
  }
});

router.post('/save', auth, async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ message: 'Invalid payment items' });
    }

    for (const item of items) {
      const studentId = String(item.studentId);
      const subjectId = String(item.subjectId);
      const targetYear = parseInt(item.year, 10);
      const targetMonth = parseInt(item.month, 10);
      const paid = Boolean(item.paid);

      if (!studentId || !subjectId || !targetYear || !targetMonth) continue;

      if (paid) {
        await Payment.findOneAndUpdate(
          {
            userId: req.userId,
            studentId,
            subjectId,
            year: targetYear,
            month: targetMonth
          },
          { $set: { paid: true } },
          { upsert: true, new: true }
        );
      } else {
        await Payment.deleteMany({
          userId: req.userId,
          studentId,
          subjectId,
          year: targetYear,
          month: targetMonth
        });
      }
    }

    res.json({ message: 'Payments saved' });
  } catch {
    res.status(500).json({ message: 'Failed to save payments' });
  }
});

module.exports = router;