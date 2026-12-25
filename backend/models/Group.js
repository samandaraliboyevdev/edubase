const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    rawTime: { type: String, required: true },
    name: { type: String, required: true },
    formattedTime: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Group', groupSchema);