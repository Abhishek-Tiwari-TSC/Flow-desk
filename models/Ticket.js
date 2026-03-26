const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  ticketId: { type: String },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  type: { type: String, enum: ['Bug', 'Feature', 'Task', 'Improvement', 'Story'], default: 'Task' },
  priority: { type: String, enum: ['Critical', 'High', 'Medium', 'Low'], default: 'Medium' },
  status: { type: String, enum: ['Open', 'In Progress', 'In Review', 'Done', 'Blocked', 'Cancelled'], default: 'Open' },
  category: { type: String, default: 'General' },
  assignedBy: { type: String, default: '' },
  assignedByEmail: { type: String, default: '' },
  dueDate: { type: Date },
  estimatedHours: { type: Number, default: 0 },
  loggedHours: { type: Number, default: 0 },
  tags: [{ type: String }],
  notes: { type: String, default: '' },
  externalAssign: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

ticketSchema.pre('save', async function () {
  if (!this.ticketId) {
    // Find the highest existing ticketId number, not count
    const last = await mongoose.model('Ticket')
      .findOne({ ticketId: { $exists: true, $ne: null } })
      .sort({ createdAt: -1 })
      .select('ticketId');

    let nextNum = 1;
    if (last && last.ticketId) {
      const lastNum = parseInt(last.ticketId.replace('FD-', ''), 10);
      if (!isNaN(lastNum)) nextNum = lastNum + 1;
    }

    // Keep incrementing until we find a ticketId that doesn't exist
    let candidate = `FD-${String(nextNum).padStart(4, '0')}`;
    while (await mongoose.model('Ticket').findOne({ ticketId: candidate })) {
      nextNum++;
      candidate = `FD-${String(nextNum).padStart(4, '0')}`;
    }

    this.ticketId = candidate;
  }
  this.updatedAt = new Date();
});

module.exports = mongoose.model('Ticket', ticketSchema);