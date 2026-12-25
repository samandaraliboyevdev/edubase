const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fullName: { type: String, required: true, trim: true },
    groups: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Group' }]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', studentSchema);