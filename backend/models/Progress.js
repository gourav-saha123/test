const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  topic: String,
  completedChapters: [String],
  currentChapter: String,
  lastAccessed: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Progress', progressSchema);
