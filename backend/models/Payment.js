const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    year: { type: Number, required: true },
    month: { type: Number, required: true },
    paid: { type: Boolean, default: true }
  },
  { timestamps: true }
);

paymentSchema.index(
  { userId: 1, studentId: 1, subjectId: 1, year: 1, month: 1 },
  { unique: true }
);

module.exports = mongoose.model('Payment', paymentSchema);